import { expect, test, type Locator, type Page } from '@playwright/test'

/*
 * On a slow phone a page can be filled in before it has its script. The
 * browser's own controls take what is typed and picked, and React and Base UI
 * would then put it back to what the page was sent with. These hold the
 * script back, fill the page in, and let it come.
 */

/** Opens the page without its script. Answers how to let it come. */
async function openEarly(page: Page, path = '/early', open: () => Promise<unknown> = () => page.goto(path, { waitUntil: 'commit' })) {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydrat/i.test(message.text())) problems.push(message.text())
  })
  let come = () => {}
  const wait = new Promise<void>((resolve) => (come = resolve))
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await wait
    await route.continue()
  })
  await open()
  const told = page.getByTestId('told')
  await expect(told).toHaveAttribute('data-awake', 'false')
  // WebKit's fonts are not ready before the page's scripts are.
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => {}), new Promise<void>((done) => setTimeout(done, 1000))]))
  return {
    problems,
    come,
    wake: async () => {
      come()
      await expect(told).toHaveAttribute('data-awake', 'true')
      return told.locator('li').allInnerTexts()
    },
  }
}

/** What the form would post now. */
const posted = (page: Page, form = page.locator('form:not([role]) >> nth=-1')) =>
  form.evaluate((form: HTMLFormElement) =>
    Object.fromEntries(
      [...new Set(new FormData(form).keys())].map((name) => [
        name,
        new FormData(form)
          .getAll(name)
          .map((value) => (typeof value === 'string' ? value : value.name))
          .filter(Boolean)
          .join(' + '),
      ])
    )
  )

/** Types at the end of what a box says. */
async function type(page: Page, name: string, text: string) {
  const box = page.getByLabel(name, { exact: true }).first()
  await box.focus()
  await box.evaluate((element: HTMLInputElement) => element.setSelectionRange(element.value.length, element.value.length))
  await page.keyboard.type(text)
}

/** Presses a choice where its words are. One that can't be changed is disabled to the browser, which Playwright would wait for. */
const press = (page: Page, text: string) => page.locator('label', { hasText: text }).click({ force: true })

/** How a row and its parts are drawn. */
const drawn = (page: Page, text: string) =>
  page.locator('label', { hasText: text }).evaluate((row) =>
    [row, ...row.querySelectorAll('span')]
      .filter((element) => element.checkVisibility({ visibilityProperty: true }))
      .map((element) => {
        const { backgroundColor, borderInlineStartColor, borderInlineStartWidth, color } = getComputedStyle(element)
        const box = element.getBoundingClientRect()
        return [backgroundColor, borderInlineStartColor, borderInlineStartWidth, color, Math.round(box.left), Math.round(box.width)].join(' ')
      })
  )

test('what is typed before the page has its script stays, and is told', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  await type(page, 'Name', ' Garden')
  await type(page, 'Title', 'Treasurer')
  await type(page, 'About', ' and one more, over the limit of forty.')
  await type(page, 'Hours', '12')
  await type(page, 'Plant', 'Ba')
  await type(page, 'Gift', '45')
  await type(page, 'Notes', 'by me')
  const notes = page.getByLabel('Notes', { exact: true })
  await notes.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(2, 4))

  expect(await wake()).toEqual([
    'name: "Ada Garden"',
    'title: "Treasurer"',
    'about: "Two lines, and one more, over the limit of forty."',
    'notes: "Kept by me"',
    'hours: 12',
    'plant: "Ba"',
    'gift: 45',
  ])
  await expect(page.getByText('49/40')).toBeVisible()
  expect(await posted(page)).toMatchObject({
    name: 'Ada Garden',
    title: 'Treasurer',
    about: 'Two lines, and one more, over the limit of forty.',
    notes: 'Kept by me',
    left: '\nLeft as it is',
    hours: '12',
    plant: 'Ba',
    gift: '45.00',
  })

  // The cursor stays too, and so typing goes on where it was.
  await expect(notes).toBeFocused()
  await page.keyboard.type('XX')
  await expect(notes).toHaveValue('KeXX by me')
  expect(problems).toEqual([])
})

test('the cursor stays in words nobody has changed', async ({ page }) => {
  const { wake } = await openEarly(page)
  const box = page.getByLabel('Left Alone')
  await box.focus()
  await box.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(5, 5))
  expect(await wake()).toEqual([])
  const at = () => box.evaluate((element: HTMLTextAreaElement) => [element.selectionStart, element.selectionEnd])
  expect(await at()).toEqual([5, 5])
  // Drawn again, as anything on the page changes.
  await page.getByRole('switch', { name: 'Reminders' }).evaluate((element: HTMLElement) => element.click())
  await expect(page.getByTestId('told')).toContainText('reminders: true')
  expect(await at()).toEqual([5, 5])
})

test('the cursor stays in a box somebody came to later, as it is drawn again', async ({ page }) => {
  const { wake } = await openEarly(page)
  await wake()
  const box = page.getByLabel('Left Alone')
  await box.focus()
  await box.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(5, 5))
  await page.getByRole('switch', { name: 'Reminders' }).evaluate((element: HTMLElement) => element.click())
  await expect(page.getByTestId('told')).toContainText('reminders: true')
  expect(await box.evaluate((element: HTMLTextAreaElement) => [element.selectionStart, element.selectionEnd])).toEqual([5, 5])
})

test('the cursor stays while the script is still taking the page over', async ({ page }) => {
  // React writes a box's words again, and a key can come before it is done with the page. This has it take
  // a break right then, as it does on a slow phone, and looks where a key would land.
  await page.addInitScript(() => {
    const seen: { awake?: string; at: number[] }[] = []
    Object.assign(window, { cursorSeen: seen })
    let isBreak = false
    const post = MessagePort.prototype.postMessage as (...all: unknown[]) => void
    MessagePort.prototype.postMessage = function (this: MessagePort, ...all: unknown[]) {
      if (isBreak) setTimeout(() => post.apply(this, all), 100)
      else post.apply(this, all)
    }
    const words = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'defaultValue')!
    Object.defineProperty(HTMLTextAreaElement.prototype, 'defaultValue', {
      ...words,
      set(this: HTMLTextAreaElement, next: string) {
        words.set!.call(this, next)
        if (document.activeElement !== this || seen.length > 0) return
        isBreak = true
        const until = performance.now() + 20
        while (performance.now() < until);
        setTimeout(() => {
          isBreak = false
          seen.push({ awake: document.querySelector<HTMLElement>('[data-testid="told"]')?.dataset.awake, at: [this.selectionStart, this.selectionEnd] })
        })
      },
    })
  })
  const { wake } = await openEarly(page)
  const box = page.getByLabel('Left Alone')
  await box.focus()
  await box.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(5, 5))
  // Not told: nobody has changed it.
  expect(await wake()).toEqual([])
  expect((await page.evaluate(() => (window as unknown as { cursorSeen: unknown[] }).cursorSeen))[0]).toEqual({ awake: 'false', at: [5, 5] })
  // Nobody has typed in it, and so it shows newer words of the app's.
  await box.evaluate((element: HTMLTextAreaElement) => (element.defaultValue = 'Newer words'))
  await expect(box).toHaveValue('Newer words')
  await box.evaluate((element: HTMLTextAreaElement) => element.setSelectionRange(5, 5))
  await page.keyboard.type('XX')
  await expect(box).toHaveValue('NewerXX words')
})

test('a list opens for somebody who is still typing in its box', async ({ page }) => {
  const { wake } = await openEarly(page)
  await type(page, 'Bed', 'be')
  await wake()
  await expect(page.getByRole('option', { name: 'Beans' })).toBeVisible()
  await expect(page.getByLabel('Bed', { exact: true }).first()).toHaveValue('be')
})

test('what is picked before the page has its script shows at once, stays, and is told', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  const rows = ['Friday', 'Saturday', 'Sunday', 'A key to the shed', 'I bring my own', 'I borrow from the shed', 'Half', 'Full', 'Reminders', 'Can’t be changed']
  for (const row of ['Saturday', 'Sunday', 'Friday', 'A key to the shed', 'I borrow from the shed', 'Full', 'Reminders', 'Can’t be changed']) {
    await press(page, row)
  }
  await page.locator('input[type="file"]').setInputFiles({ name: 'plan.txt', mimeType: 'text/plain', buffer: Buffer.from('A plan') })
  await page.locator('input[type="range"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.mouse.move(0, 0)
  await page.waitForTimeout(400)
  const before: Record<string, string[]> = {}
  for (const row of rows) before[row] = await drawn(page, row)

  expect(await wake()).toEqual([
    'water: 21',
    'papers: ["plan.txt"]',
    // One after another, and none is lost for the next.
    'days: []',
    'days: ["saturday"]',
    'days: ["saturday","sunday"]',
    'key: true',
    'tools: "borrow"',
    'size: "full"',
    'reminders: true',
  ])
  expect(await posted(page)).toMatchObject({ days: 'saturday + sunday', key: 'on', tools: 'borrow', size: 'full', reminders: 'on', water: '21', papers: 'plan.txt' })
  await expect(page.getByRole('checkbox', { name: 'Friday' })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Sunday' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'I borrow from the shed' })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Can’t be changed' })).not.toBeChecked()

  // The script changes nothing in how they look, but for the switch's word, which comes with it.
  await page.waitForTimeout(400)
  for (const row of rows.filter((name) => name !== 'Reminders')) expect.soft(await drawn(page, row), row).toEqual(before[row])
  expect((await drawn(page, 'Reminders')).slice(-2), 'the track and its thumb').toEqual(before.Reminders.slice(-2))
  await expect(page.locator('label', { hasText: 'Reminders' }).getByText('On', { exact: true })).toBeVisible()

  // They work as before.
  await page.getByRole('checkbox', { name: 'Sunday' }).click()
  await page.locator('label', { hasText: 'Half' }).click()
  expect(await posted(page)).toMatchObject({ days: 'saturday', size: 'half' })
  expect(problems).toEqual([])
})

test('a switch the browser puts back as the page is opened again is no press', async ({ page }) => {
  await (await openEarly(page)).wake()
  await page.getByRole('switch', { name: 'Reminders' }).click()
  // The browsers differ in what they put back, so do here what one may do: turn it on before the script is there.
  await page.unrouteAll()
  const { wake } = await openEarly(page, '/early', () => page.reload({ waitUntil: 'commit' }))
  const native = page.locator('label', { hasText: 'Reminders' }).locator('input')
  await native.evaluate((input: HTMLInputElement) => (input.checked = true))
  expect((await wake()).filter((line) => line.startsWith('reminders'))).toEqual([])
  await page.getByRole('checkbox', { name: 'A key to the shed' }).click()
  await expect(page.getByRole('switch', { name: 'Reminders' })).not.toBeChecked()
  await expect(native).not.toBeChecked()
})

test('a sidebar scrolled before the page has its script stays there', async ({ page }) => {
  const { wake } = await openEarly(page)
  const column = page.getByTestId('column')
  await column.evaluate((element) => (element.scrollTop = 40))
  await wake()
  await expect(column).toHaveJSProperty('scrollTop', 40)
})

test('a sidebar nobody has scrolled shows the current page', async ({ page }) => {
  const { wake } = await openEarly(page)
  const column = page.getByTestId('column')
  await expect(column).toHaveJSProperty('scrollTop', 0)
  await wake()
  await expect(page.getByRole('link', { name: 'Plot 30' })).toBeInViewport()
})

/** Fills a box anew, as somebody does who has a value to change. */
async function retype(page: Page, name: string, text: string) {
  await page.getByLabel(name, { exact: true }).first().fill('')
  await type(page, name, text)
}

/** Fills in the amounts, the numbers, and the date, most of which had one already. */
async function fillIn(page: Page) {
  await type(page, 'Gift', '45')
  await retype(page, 'Dues', '1,250.5')
  await retype(page, 'Other share', '$20')
  await retype(page, 'Starts', 'April 2, 2027')
  await type(page, 'Hours', '12')
  await retype(page, 'Width', '1,250.25')
}

test('an amount, a number, and a date are posted as they were typed before the page has its script, and plainly from then on', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  // What the page was sent with is posted once, too, and nothing is posted twice.
  const names = ['gift', 'dues', 'share', 'starts', 'hours', 'width']
  const times = () => page.locator('form:not([role]) >> nth=-1').evaluate((form: HTMLFormElement, all) => all.map((name) => new FormData(form).getAll(name).length), names)
  expect(await posted(page)).toMatchObject({ gift: '', dues: '40.00', share: '15.00', starts: 'Mar 14, 2027', hours: '', width: '3.5' })
  await fillIn(page)
  expect(await posted(page)).toMatchObject({ gift: '45', dues: '1,250.5', share: '$20', starts: 'April 2, 2027', hours: '12', width: '1,250.25' })
  expect(await times()).toEqual([1, 1, 1, 1, 1, 1])

  const told = await wake()
  expect(told).toContain('gift: 45')
  expect(told).toContain('dues: 1250.5')
  expect(told).toContain('share: 20')
  // Its box was left before the script came.
  expect(told).toContain('starts: "2027-04-02"')
  expect(await posted(page)).toMatchObject({ gift: '45.00', dues: '1250.50', share: '20.00', starts: '2027-04-02', hours: '12', width: '1250.25' })
  expect(await times()).toEqual([1, 1, 1, 1, 1, 1])
  await expect(page.getByLabel('Starts', { exact: true })).toHaveValue('Apr 2, 2027')
  expect(problems).toEqual([])
})

test('a date somebody is still typing as the script comes is taken once they leave it', async ({ page }) => {
  const { wake } = await openEarly(page)
  await retype(page, 'Starts', 'April 2, 2027')
  expect(await wake()).toEqual([])
  const box = page.getByLabel('Starts', { exact: true })
  await expect(box).toBeFocused()
  await expect(box).toHaveValue('April 2, 2027')
  expect(await posted(page)).toMatchObject({ starts: '2027-04-02' })
  await page.getByLabel('Name', { exact: true }).focus()
  await expect(page.getByTestId('told')).toContainText('starts: "2027-04-02"')
  await expect(box).toHaveValue('Apr 2, 2027')
})

/** The names a screen reader finds them by, and what they are. */
const NAMED = [
  ['checkbox', 'Friday'],
  ['checkbox', 'Saturday'],
  ['checkbox', 'A key to the shed'],
  ['radio', 'I bring my own'],
  ['radio', 'Half'],
  ['switch', 'Reminders'],
] as const

/** Works the choices with a keyboard alone, from the box before them. */
async function chooseByKey(page: Page) {
  const next = async (role: 'checkbox' | 'radio' | 'switch', name: string) => {
    await page.keyboard.press('Tab')
    await expect(page.getByRole(role, { name, exact: true })).toBeFocused()
  }
  await page.getByLabel('Left Alone').focus()
  await next('checkbox', 'Friday')
  await page.keyboard.press('Space')
  await next('checkbox', 'Saturday')
  await page.keyboard.press('Space')
  await next('checkbox', 'Sunday')
  await next('checkbox', 'A key to the shed')
  // A group is one stop, at the one that is chosen.
  await page.keyboard.press('Tab')
}

test('a choice has its name, and works by keyboard, before the page has its script', async ({ page, browserName }) => {
  // Safari's Tab passes by what isn't text, until somebody sets it otherwise.
  test.skip(browserName === 'webkit')
  const { problems, wake } = await openEarly(page)
  for (const [role, name] of NAMED) await expect(page.getByRole(role, { name, exact: true })).toHaveCount(1)
  await expect(page.getByRole('checkbox', { name: 'Friday' })).toBeChecked()
  await chooseByKey(page)
  await expect(page.getByRole('radio', { name: 'I bring my own' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  const borrow = page.getByRole('radio', { name: 'I borrow from the shed' })
  await expect(borrow).toBeFocused()
  await expect(borrow).toBeChecked()
  const ring = () => page.locator('label', { hasText: 'I borrow from the shed' }).locator('> span').first().evaluate((drawn) => getComputedStyle(drawn).outlineStyle)
  expect(await ring()).toBe('solid')
  expect(await posted(page)).toMatchObject({ days: 'saturday', tools: 'borrow' })

  expect(await wake()).toEqual(['days: []', 'days: ["saturday"]', 'tools: "borrow"'])
  // Focus stays where it was, and the keys go on from there.
  await expect(borrow).toBeFocused()
  await expect(borrow).toBeChecked()
  expect(await ring()).toBe('solid')
  await page.keyboard.press('ArrowUp')
  await expect(page.getByRole('radio', { name: 'I bring my own' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('radio', { name: 'Half' })).toBeFocused()
  for (const [role, name] of NAMED) await expect(page.getByRole(role, { name, exact: true })).toHaveCount(1)
  expect(problems).toEqual([])
})

/** Whether a choice is the one that is drawn, and no longer the browser's own. Not `toHaveJSProperty`, after which Playwright's Firefox crashes. */
const expectLasting = (choice: Locator) => expect.poll(() => choice.evaluate((element) => element.tagName)).toBe('SPAN')

/** Where a choice is drawn: the box, the circle, or the track, and not its words. */
const middleOf = async (page: Page, text: string) => {
  const spot = page.locator('label', { hasText: text }).locator('[data-drawn]')
  await spot.scrollIntoViewIfNeeded()
  const { x, y, width, height } = (await spot.boundingBox())!
  return { x: x + width / 2, y: y + height / 2 }
}

for (const [row, role, told, post] of [
  ['Saturday', 'checkbox', 'days: ["friday","saturday"]', { days: 'friday + saturday' }],
  ['I borrow from the shed', 'radio', 'tools: "borrow"', { tools: 'borrow' }],
  ['Full', 'radio', 'size: "full"', { size: 'full' }],
  ['Reminders', 'switch', 'reminders: true', { reminders: 'on' }],
] as const) {
  test(`a press on “${row}” counts where the script comes before it is over`, async ({ page }) => {
    const { problems, wake } = await openEarly(page)
    const { x, y } = await middleOf(page, row)
    await page.mouse.move(x, y)
    await page.mouse.down()
    expect(await wake()).toEqual([])
    // Longer than anything takes to notice.
    await page.waitForTimeout(200)
    await page.mouse.up()
    await expect(page.getByTestId('told').locator('li')).toHaveText([told])
    const choice = page.getByRole(role, { name: row })
    await expect(choice).toBeChecked()
    expect(await posted(page)).toMatchObject(post)

    // It is one like the others from then on.
    await expectLasting(choice)
    await page.mouse.move(0, 0)
    if (role === 'radio') await press(page, row === 'Full' ? 'Half' : 'I bring my own')
    else await page.mouse.click(x, y)
    await expect(choice).not.toBeChecked()
    expect(problems).toEqual([])
  })
}

/** Opens the page, has its script come after `before`, and React wait with it until somebody presses something: it puts its work off with messages, and does it at once then. Answers how to let the messages go. */
async function openWaiting(page: Page, before: () => Promise<unknown> = async () => {}) {
  await page.addInitScript(() => {
    const send = MessagePort.prototype.postMessage
    const held: (() => void)[] = []
    const window_ = window as unknown as { hold: boolean; held: typeof held }
    window_.hold = true
    window_.held = held
    MessagePort.prototype.postMessage = function (this: MessagePort, ...rest: unknown[]) {
      const go = () => Reflect.apply(send, this, rest)
      if (window_.hold) held.push(go)
      else go()
    }
  })
  const { problems, come } = await openEarly(page)
  await before()
  come()
  await page.waitForFunction(() => (window as unknown as { held: unknown[] }).held.length > 0)
  await page.waitForTimeout(500)
  const told = page.getByTestId('told')
  await expect(told).toHaveAttribute('data-awake', 'false')
  return {
    problems,
    letGo: async () => {
      await page.evaluate(() => {
        const window_ = window as unknown as { hold: boolean; held: (() => void)[] }
        window_.hold = false
        for (const go of window_.held.splice(0)) go()
      })
      await expect(told).toHaveAttribute('data-awake', 'true')
    },
  }
}

test('a press that makes React take the page over counts', async ({ page }) => {
  const { problems, letGo } = await openWaiting(page)
  const { x, y } = await middleOf(page, 'Saturday')
  const saturday = page.getByRole('checkbox', { name: 'Saturday' })
  await page.mouse.move(x, y)
  await page.mouse.down()
  // The press woke it, and nothing else did.
  await expectLasting(saturday)
  await page.waitForTimeout(100)
  await page.mouse.up()
  await letGo()
  await expect(page.getByTestId('told').locator('li')).toHaveText(['days: ["friday","saturday"]'])
  await expect(saturday).toBeChecked()
  await expect(saturday).toBeFocused()
  expect(problems).toEqual([])
})

test('a press that makes React take the page over picks nothing where it only ends', async ({ page }) => {
  const saturday = page.getByRole('checkbox', { name: 'Saturday' })
  // It has the focus from then on.
  const { problems, letGo } = await openWaiting(page, () => press(page, 'Saturday'))
  await expect(saturday).toBeFocused()
  // Beside each other, so both are in sight.
  const [picked, other] = [await middleOf(page, 'Saturday'), await middleOf(page, 'Sunday')]
  await page.mouse.move(other.x, other.y)
  await page.mouse.down()
  await expectLasting(saturday)
  await page.mouse.move(picked.x, picked.y)
  await page.mouse.up()
  await letGo()
  await page.waitForTimeout(100)
  await expect(page.getByTestId('told').locator('li')).toHaveText(['days: ["friday","saturday"]'])
  await expect(saturday).toBeChecked()
  expect(problems).toEqual([])
})

test('a press takes back what was picked before, as the script comes', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  await press(page, 'I borrow from the shed')
  const { x, y } = await middleOf(page, 'I bring my own')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await wake()
  await page.waitForTimeout(200)
  await page.mouse.up()
  await expect(page.getByTestId('told').locator('li')).toHaveText(['tools: "borrow"', 'tools: "own"'])
  await expect(page.getByRole('radio', { name: 'I bring my own' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'I borrow from the shed' })).not.toBeChecked()
  expect(problems).toEqual([])
})

test('a press that ends elsewhere leaves what was picked before, as the script comes', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  await press(page, 'I borrow from the shed')
  const { x, y } = await middleOf(page, 'I borrow from the shed')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await wake()
  await page.waitForTimeout(200)
  await page.mouse.move(2, 2)
  await page.mouse.up()
  await expect(page.getByTestId('told').locator('li')).toHaveText(['tools: "borrow"'])
  await expect(page.getByRole('radio', { name: 'I borrow from the shed' })).toBeChecked()
  expect(problems).toEqual([])
})

test('a press that was over before the script came counts once, and so does the next one', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  const { x, y } = await middleOf(page, 'Saturday')
  await page.mouse.click(x, y)
  await wake()
  const told = page.getByTestId('told').locator('li')
  await expect(told).toHaveText(['days: ["friday","saturday"]'])
  await page.mouse.click(x, y)
  await expect(told).toHaveText(['days: ["friday","saturday"]', 'days: ["friday"]'])
  await expect(page.getByRole('checkbox', { name: 'Saturday' })).not.toBeChecked()
  expect(problems).toEqual([])
})

test('a press from a box somebody typed in counts, as the script comes', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  await page.getByRole('textbox').first().focus()
  const { x, y } = await middleOf(page, 'Saturday')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await wake()
  await page.waitForTimeout(200)
  await page.mouse.up()
  await expect(page.getByTestId('told').locator('li')).toHaveText(['days: ["friday","saturday"]'])
  await expect(page.getByRole('checkbox', { name: 'Saturday' })).toBeChecked()
  expect(problems).toEqual([])
})

test('a press that ends elsewhere picks nothing, as the script comes', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  const { x, y } = await middleOf(page, 'Saturday')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await wake()
  await page.mouse.move(2, 2)
  await page.mouse.up()
  const saturday = page.getByRole('checkbox', { name: 'Saturday' })
  await expectLasting(saturday)
  await expect(saturday).not.toBeChecked()
  await expect(page.getByTestId('told').locator('li')).toHaveCount(0)
  await page.mouse.click(x, y)
  await expect(saturday).toBeChecked()
  expect(problems).toEqual([])
})

test('a finger on a choice counts where the script comes before it is lifted', async ({ page, browserName, context }) => {
  // Only Chromium can be told where a finger is, and when it is lifted.
  test.skip(browserName !== 'chromium')
  const { problems, wake } = await openEarly(page)
  const { x, y } = await middleOf(page, 'Saturday')
  const client = await context.newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await wake()
  await page.waitForTimeout(200)
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.getByTestId('told').locator('li')).toHaveText(['days: ["friday","saturday"]'])
  const saturday = page.getByRole('checkbox', { name: 'Saturday' })
  await expect(saturday).toBeChecked()
  await expectLasting(saturday)
  expect(problems).toEqual([])
})

test('a press on a radio’s words counts where the script comes before it is over', async ({ page }) => {
  const { problems, wake } = await openEarly(page)
  const words = page.getByText('I borrow from the shed')
  await words.scrollIntoViewIfNeeded()
  await words.hover()
  await page.mouse.down()
  await wake()
  await page.waitForTimeout(200)
  await page.mouse.up()
  await expect(page.getByTestId('told').locator('li')).toHaveText(['tools: "borrow"'])
  await expect(page.getByRole('radio', { name: 'I borrow from the shed' })).toBeChecked()
  expect(problems).toEqual([])
})

for (const [role, name, told] of [
  ['checkbox', 'Saturday', 'days: ["friday","saturday"]'],
  ['radio', 'I borrow from the shed', 'tools: "borrow"'],
] as const) {
  test(`a key on a ${role} counts where the script comes before it is let go of`, async ({ page }) => {
    const { problems, wake } = await openEarly(page)
    const choice = page.getByRole(role, { name })
    await choice.focus()
    await page.keyboard.down('Space')
    await wake()
    await page.waitForTimeout(200)
    await page.keyboard.up('Space')
    await expect(page.getByTestId('told').locator('li')).toHaveText([told])
    await expect(choice).toBeChecked()
    await expect(choice).toBeFocused()
    expect(problems).toEqual([])
  })
}

test('a press on a switch counts as the script comes, on a page that is opened again too', async ({ page }) => {
  await (await openEarly(page)).wake()
  // A browser scrolls such a page back to where it was, which would take the switch from under the mouse.
  await page.getByRole('switch', { name: 'Reminders' }).scrollIntoViewIfNeeded()
  await page.waitForTimeout(500)
  await page.unrouteAll()
  const { problems, wake } = await openEarly(page, '/early', () => page.reload({ waitUntil: 'commit' }))
  const { x, y } = await middleOf(page, 'Reminders')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await wake()
  await page.waitForTimeout(200)
  await page.mouse.up()
  await expect(page.getByTestId('told').locator('li')).toHaveText(['reminders: true'])
  await expect(page.getByRole('switch', { name: 'Reminders' })).toBeChecked()
  expect(problems).toEqual([])
})

test('a choice an app knows only in the browser is nobody’s pick', async ({ page }) => {
  const { problems, wake } = await openEarly(page, '/early/kept')
  await wake()
  for (const how of ['store', 'layout', 'effect']) {
    const form = page.getByTestId(how)
    await expect(form.getByRole('checkbox', { name: 'Compact rows' })).toBeChecked()
    await expect(form.getByRole('switch', { name: 'Dark' })).toBeChecked()
    await expect(form.getByRole('radio', { name: 'Large' })).toBeChecked()
    expect(await posted(page, form), how).toEqual({ compact: 'on', dark: 'on', size: 'large', shown: 'plots + tools' })
  }
  await expect(page.getByTestId('told').locator('li')).toHaveCount(0)
  expect(problems).toEqual([])
})

test('somebody’s pick counts over what the app knew only in the browser', async ({ page }) => {
  const { wake } = await openEarly(page, '/early/kept')
  const form = page.getByTestId('store')
  // Ticked by both, so there is nothing to tell. The size was left alone.
  await form.locator('label', { hasText: 'Compact rows' }).click()
  await form.locator('label', { hasText: 'Plots' }).click()
  expect(await wake()).toEqual(['store shown: ["tools"]'])
  await expect(form.getByRole('checkbox', { name: 'Compact rows' })).toBeChecked()
})

test('a Field’s label names its box, and a press on it ticks it, before the page has its script', async ({ page }) => {
  const { problems, wake } = await openEarly(page, '/early/kept')
  const form = page.getByTestId('named')
  const box = form.getByRole('checkbox', { name: 'Agree to the Rules' })
  const mail = form.getByRole('switch', { name: 'Letters by Mail' })
  await expect(box).toHaveCount(1)
  await form.getByText('Agree to the Rules').click()
  await form.getByText('Letters by Mail').click()
  await expect(box).toBeChecked()
  await expect(mail).toBeChecked()
  expect(await wake()).toEqual(['agree: true', 'mail: true'])
  await expect(box).toBeChecked()
  // The app gave it focus as soon as it could, which the lasting one has.
  await expect(box).toBeFocused()
  await form.getByText('Letters by Mail').click()
  await expect(mail).not.toBeChecked()
  expect(problems).toEqual([])
})

test('a number is posted whole and once, and nothing that is disabled', async ({ page }) => {
  const { problems, wake } = await openEarly(page, '/early/kept')
  const form = page.getByTestId('numbers')
  expect(await posted(page, form)).toEqual({ depth: '3.14159', part: '7.25%', rate: '7%', fine: '1.00008', beds: '5 + 5 + 1,234', height: '1,234', two: '1,234.50 + 1,234.50' })
  await retype(page, 'Part', '7.125')
  expect(await wake()).toEqual(['part: 0.07125'])
  expect(await posted(page, form)).toEqual({ depth: '3.14159', part: '7.125e-2', rate: '7e-2', fine: '1.00008', beds: '5 + 5 + 1234', height: '1.234e+0', two: '1234.50 + 1234.50' })
  // Also to an app that asks as soon as it can.
  await expect(form).toHaveAttribute('data-draft', /^5 \+ 5 \+ 1,?234$/)
  await expect(page.getByLabel('Depth', { exact: true })).toHaveValue('3.14159')
  expect(problems).toEqual([])
})

test('a number is shown whole, and typed, pasted, and stepped as any other', async ({ page }) => {
  const { wake } = await openEarly(page, '/early/kept')
  await wake()
  const told = page.getByTestId('told').locator('li')
  const [depth, part, rate, fine] = ['Depth', 'Part', 'Rate', 'Fine'].map((name) => page.getByLabel(name, { exact: true }))

  // A digit more, where there is one decimal already, and no second decimal mark.
  await depth.press('End')
  await page.keyboard.type('.27')
  await expect(depth).toHaveValue('3.1415927')
  await depth.blur()
  await expect(depth).toHaveValue('3.1415927')
  await expect(told.last()).toHaveText('depth: 3.1415927')

  await part.press('ControlOrMeta+a')
  await page.keyboard.type('4.375')
  await expect(told.last()).toHaveText('part: 0.04375')
  await part.blur()
  await expect(part).toHaveValue('4.375%')

  // Pasted into the middle, it goes where the cursor is.
  await page.getByLabel('For Everyone').fill('99')
  await page.getByLabel('For Everyone').press('ControlOrMeta+a')
  await page.keyboard.press('ControlOrMeta+c')
  await depth.press('End')
  await page.keyboard.press('ControlOrMeta+v')
  await expect(depth).toHaveValue('3.141592799')
  await expect(told.last()).toHaveText('depth: 3.141592799')

  for (const [box, name, values] of [
    [rate, 'rate', ['0.0725', '0.075', '0.0775', '0.08', '0.0825']],
    [fine, 'fine', ['1.00009', '1.0001', '1.00011', '1.00012', '1.00013']],
  ] as const) {
    await box.focus()
    for (const value of values) {
      await page.keyboard.press('ArrowUp')
      await expect(told.last()).toHaveText(`${name}: ${value}`)
    }
  }
  await expect(rate).toHaveValue('8.25%')
})

test('what somebody types stays as they type it where the app or a limit makes another number of it', async ({ page }) => {
  const { wake } = await openEarly(page, '/early/kept')
  await wake()
  const told = page.getByTestId('told').locator('li')
  const [dose, slope, feet] = ['Dose', 'Slope', 'Feet'].map((name) => page.getByLabel(name, { exact: true }))

  // 0 is under the least, and 0.0001 at once.
  await dose.press('ControlOrMeta+a')
  await page.keyboard.type('0.025')
  await expect(dose).toHaveValue('0.025')
  await expect(told.last()).toHaveText('dose: 0.025')
  await dose.blur()
  await expect(dose).toHaveValue('0.025')

  await slope.evaluate((box: HTMLInputElement) => (box.focus(), box.setSelectionRange(0, box.value.length - 1)))
  await page.keyboard.type('0.75')
  await expect(slope).toHaveValue('0.75%')
  await expect(told.last()).toHaveText('slope: 0.0075')

  // The app keeps it in meters.
  await feet.press('ControlOrMeta+a')
  await page.keyboard.type('3.35')
  await expect(feet).toHaveValue('3.35')
  await feet.blur()
  await expect(feet).toHaveValue('3.35')
})

test('what is pasted is read, and what is no number changes nothing', async ({ page }) => {
  const { wake } = await openEarly(page, '/early/kept')
  await wake()
  const told = page.getByTestId('told').locator('li')
  const depth = page.getByLabel('Depth', { exact: true })
  const paste = async (words: string) => {
    await page.getByLabel('For Everyone').fill(words)
    await page.getByLabel('For Everyone').press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+c')
    await depth.press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+v')
    await depth.blur()
  }

  await paste('abc')
  await expect(depth).toHaveValue('3.14159')
  await expect(told.filter({ hasText: 'depth' })).toHaveCount(0)
  // With a space on either side, as from a table.
  await paste(' 7.12345 ')
  await expect(depth).toHaveValue('7.12345')
  await expect(told.last()).toHaveText('depth: 7.12345')
})

test('a number is typed, pasted, edited, and stepped in the digits of a page in Bengali', async ({ page }) => {
  const { problems, wake } = await openEarly(page, '/early/kept')
  const form = page.getByTestId('bengali')
  const [weight, cover] = ['Weight', 'Cover'].map((name) => page.getByLabel(name, { exact: true }))
  await expect(weight).toHaveValue('১,২৩৪.৫')
  await expect(cover).toHaveValue('৪০%')

  // Before the page has its script.
  await type(page, 'Weight', '৬')
  expect(await posted(page, form)).toEqual({ weight: '১,২৩৪.৫৬', cover: '৪০%' })
  expect(await wake()).toEqual(['weight: 1234.56'])
  await expect(weight).toHaveValue('১,২৩৪.৫৬')
  expect(await posted(page, form)).toEqual({ weight: '1234.56', cover: '4e-1' })

  // Into the middle, and out of it: the cursor stays where it is.
  const told = page.getByTestId('told').locator('li')
  const at = (box: typeof weight, from: number, to = from) => box.evaluate((input: HTMLInputElement, [from, to]) => (input.focus(), input.setSelectionRange(from, to)), [from, to])
  const cursor = (box: typeof weight) => box.evaluate((input: HTMLInputElement) => input.selectionStart)
  await at(weight, 3)
  await page.keyboard.type('৭৮')
  await expect(weight).toHaveValue('১,২৭৮৩৪.৫৬')
  expect(await cursor(weight)).toBe(5)
  await expect(told.last()).toHaveText('weight: 127834.56')
  await page.keyboard.press('Backspace')
  await expect(weight).toHaveValue('১,২৭৩৪.৫৬')
  expect(await cursor(weight)).toBe(4)
  await weight.blur()
  await expect(weight).toHaveValue('১২,৭৩৪.৫৬')

  // On a keyboard with other digits, and then a step.
  await weight.press('ControlOrMeta+a')
  await page.keyboard.type('12.5')
  await expect(weight).toHaveValue('12.5')
  await weight.blur()
  await expect(weight).toHaveValue('১২.৫')
  await weight.press('ArrowUp')
  await expect(weight).toHaveValue('১৩.৫')
  await expect(told.last()).toHaveText('weight: 13.5')

  // Playwright presses no key for a letter that its keyboard doesn't have, and types it all the same.
  const isTaken = (key: string) => weight.evaluate((input, key) => input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })), key)
  expect(await isTaken('৭')).toBe(true)
  expect(await isTaken('ক')).toBe(false)

  // What is no number isn't taken, by key or otherwise.
  await weight.press('End')
  await page.keyboard.type('ক')
  await expect(weight).toHaveValue('১৩.৫')
  await page.keyboard.insertText('ক')
  await expect(weight).toHaveValue('১৩.৫')

  await cover.press('ControlOrMeta+a')
  await page.keyboard.type('৪৫')
  await cover.blur()
  await expect(cover).toHaveValue('৪৫%')
  await expect(told.last()).toHaveText('cover: 0.45')
  await cover.fill('')
  await cover.blur()
  await expect(told.last()).toHaveText('cover: null')
  expect(await posted(page, form)).toEqual({ weight: '13.5', cover: '' })
  expect(problems).toEqual([])
})

test('a page in English takes the digits of any script, and writes its own', async ({ page }) => {
  const { wake } = await openEarly(page, '/early/kept')
  await retype(page, 'Depth', '১২.৫')
  expect(await wake()).toEqual(['depth: 12.5'])
  const told = page.getByTestId('told').locator('li')
  const depth = page.getByLabel('Depth', { exact: true })
  // As it was typed for as long as somebody is at it.
  await expect(depth).toHaveValue('১২.৫')
  await depth.press('End')
  await page.keyboard.type('৭')
  await expect(depth).toHaveValue('১২.৫৭')
  await expect(told.last()).toHaveText('depth: 12.57')
  await depth.blur()
  await expect(depth).toHaveValue('12.57')

  const copy = async (words: string) => {
    await page.getByLabel('For Everyone').fill(words)
    await page.getByLabel('For Everyone').press('ControlOrMeta+a')
    await page.keyboard.press('ControlOrMeta+c')
  }
  await copy('৩৪')
  await depth.evaluate((input: HTMLInputElement) => (input.focus(), input.setSelectionRange(1, 1)))
  await page.keyboard.press('ControlOrMeta+v')
  await expect(depth).toHaveValue('1342.57')
  expect(await depth.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(3)
  await expect(told.last()).toHaveText('depth: 1342.57')
  for (const [typed, shown] of [['٥٦', '56'], ['۷۸', '78'], ['９０', '90']]) {
    await depth.press('ControlOrMeta+a')
    await page.keyboard.type(typed)
    await expect(depth).toHaveValue(typed)
    await depth.blur()
    await expect(depth).toHaveValue(shown)
    await expect(told.last()).toHaveText(`depth: ${shown}`)
  }
})

test('a browser gives back what was typed to the box it was typed in', async ({ page }) => {
  await (await openEarly(page, '/early/kept')).wake()
  await page.getByLabel('For the Treasurer').fill('To one alone')
  await page.getByLabel('For Everyone').fill('To all')
  await page.unrouteAll()
  await page.goto('/early')
  const { wake } = await openEarly(page, '', () => page.goBack({ waitUntil: 'commit' }))
  await wake()
  // Not every browser gives back a box without a name. None is to give it to another.
  await expect(page.getByLabel('For the Treasurer')).toHaveValue(/^(To one alone)?$/)
  await expect(page.getByLabel('For Everyone')).toHaveValue(/^(To all)?$/)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('a ticked box posts nothing but its own value', async ({ page }) => {
    await page.goto('/early/kept')
    const form = page.getByTestId('named')
    expect(await posted(page, form)).toEqual({})
    await press(page, 'A key')
    await form.getByText('Letters by Mail').click()
    expect(await posted(page, form)).toEqual({ key: 'on', mail: 'on' })
  })

  test('every choice has its name, works by keyboard, and is posted', async ({ page, browserName }) => {
    test.skip(browserName === 'webkit')
    await page.goto('/early')
    for (const [role, name] of NAMED) await expect(page.getByRole(role, { name, exact: true })).toHaveCount(1)
    await chooseByKey(page)
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('radio', { name: 'I borrow from the shed' })).toBeChecked()
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('radio', { name: 'Full' })).toBeChecked()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await expect(page.getByRole('switch', { name: 'Reminders' })).toBeChecked()
    expect(await posted(page)).toMatchObject({ days: 'saturday', tools: 'borrow', size: 'full', reminders: 'on' })
  })

  test('what is drawn follows it, and what can’t be changed stays', async ({ page }) => {
    await page.goto('/early')
    const saturday = await drawn(page, 'Saturday')
    const friday = await drawn(page, 'Friday')
    await press(page, 'Saturday')
    await press(page, 'Friday')
    await press(page, 'Can’t be changed')
    await page.mouse.move(0, 0)
    await expect.poll(() => drawn(page, 'Saturday')).not.toEqual(saturday)
    await expect.poll(() => drawn(page, 'Friday')).not.toEqual(friday)
    expect((await posted(page)).days).toBe('saturday')
    expect(await posted(page)).not.toHaveProperty('held')
  })

  test('amounts, numbers, and dates are posted as they were typed', async ({ page }) => {
    await page.goto('/early')
    await fillIn(page)
    expect(await posted(page)).toMatchObject({ gift: '45', dues: '1,250.5', share: '$20', starts: 'April 2, 2027', hours: '12', width: '1,250.25' })
  })
})
