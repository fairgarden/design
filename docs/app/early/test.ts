import { expect, test, type Page } from '@playwright/test'

/*
 * On a slow phone a page can be filled in before it has its script. The
 * browser's own controls take what is typed and picked, and React and Base UI
 * would then put it back to what the page was sent with. These hold the
 * script back, fill the page in, and let it come.
 */

/** Opens the page without its script. Answers how to let it come. */
async function openEarly(page: Page) {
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
  await page.goto('/early', { waitUntil: 'commit' })
  const told = page.getByTestId('told')
  await expect(told).toHaveAttribute('data-awake', 'false')
  // WebKit's fonts are not ready before the page's scripts are.
  await page.evaluate(() => Promise.race([document.fonts.ready.then(() => {}), new Promise<void>((done) => setTimeout(done, 1000))]))
  return {
    problems,
    wake: async () => {
      come()
      await expect(told).toHaveAttribute('data-awake', 'true')
      return told.locator('li').allInnerTexts()
    },
  }
}

/** What the form would post now. */
const posted = (page: Page) =>
  page.locator('form:not([role]) >> nth=-1').evaluate((form: HTMLFormElement) =>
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
    await page.locator('label', { hasText: row }).click()
  }
  await page.locator('input[type="file"]').setInputFiles({ name: 'plan.txt', mimeType: 'text/plain', buffer: Buffer.from('A plan') })
  await page.locator('input[type="range"]').focus()
  await page.keyboard.press('ArrowRight')
  await page.mouse.move(0, 0)
  await page.waitForTimeout(400)
  const before: Record<string, string[]> = {}
  for (const row of rows) before[row] = await drawn(page, row)

  expect(await wake()).toEqual([
    // One after another, and none is lost for the next.
    'days: []',
    'days: ["saturday"]',
    'days: ["saturday","sunday"]',
    'key: true',
    'tools: "borrow"',
    'size: "full"',
    'reminders: true',
    'water: 21',
    'papers: ["plan.txt"]',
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
  let come = () => {}
  const wait = new Promise<void>((resolve) => (come = resolve))
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await wait
    await route.continue()
  })
  await page.reload({ waitUntil: 'commit' })
  const told = page.getByTestId('told')
  await expect(told).toHaveAttribute('data-awake', 'false')
  const native = page.locator('label', { hasText: 'Reminders' }).locator('input')
  await native.evaluate((input: HTMLInputElement) => (input.checked = true))
  come()
  await expect(told).toHaveAttribute('data-awake', 'true')
  expect((await told.locator('li').allInnerTexts()).filter((line) => line.startsWith('reminders'))).toEqual([])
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
