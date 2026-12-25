import path from 'node:path'
import { devices, test, expect, type Locator, type Page } from '@playwright/test'
import { asChromeOnAndroid, selectByTouch, selectWords, TOUCH_TO_SEARCH, wordsAt } from '../../../../../selecting'

const route = `/preview${path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')}`

async function open(page: Page, dir: 'ltr' | 'rtl' = 'ltr') {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(route)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  if (dir === 'rtl') await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'))
}

const panel = (page: Page) => page.getByRole('complementary')
const threadOn = (page: Page, section: string) => page.getByRole('link', { name: `One comment on ${section}` }).first()

/** Every paragraph of the text, in the page: which nothing here may move. */
const places = (page: Page) =>
  page.locator('[data-fgd-paragraph]').evaluateAll((paragraphs) =>
    paragraphs.map((paragraph) => {
      const { left, top, width, height } = paragraph.getBoundingClientRect()
      return [left, top + window.scrollY, width, height].map(Math.round).join(' ')
    })
  )

/** The panel, the page's column and the frame's columns round it, by the writing direction. */
const frame = (page: Page) =>
  page.evaluate(() => {
    const body = document.body.getBoundingClientRect()
    const rtl = getComputedStyle(document.documentElement).direction === 'rtl'
    const of = (element: Element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect()
      const [start, end] = rtl ? [body.right - right, body.right - left] : [left - body.left, right - body.left]
      return { start: Math.round(start), end: Math.round(end), top: Math.round(top), bottom: Math.round(bottom) }
    }
    const main = document.querySelector('main')!
    const sidebar = main.parentElement!.firstElementChild!
    return {
      window: { across: Math.round(body.width), down: window.innerHeight },
      panel: of(document.querySelector('aside')!),
      words: of(document.querySelector('[data-fgd-text]')!),
      main: of(main),
      frame: of(main.parentElement!),
      sidebar: sidebar === main || sidebar.getClientRects().length === 0 ? null : of(sidebar),
    }
  })

for (const dir of ['ltr', 'rtl'] as const) {
  test(`the panel is at the foot of the page's column up to 1279 px, and in a column of its own from there, ${dir}`, async ({ page }) => {
    for (const width of [360, 768, 1024, 1279, 1280, 1439, 1440, 1700]) {
      await page.setViewportSize({ width, height: 800 })
      await open(page, dir)
      const before = await places(page)
      await threadOn(page, 'Section 3').click()
      await expect(panel(page)).toBeVisible()
      const at = await frame(page)
      expect(await places(page), `${width} px: no word has moved`).toEqual(before)

      if (width < 1280) {
        // From the sidebar's rule, where there is one, and across the rest of the window.
        const from = at.sidebar ? at.sidebar.end + 1 : 0
        expect([at.panel.start, at.panel.end, at.panel.bottom], `${width} px`).toEqual([from, at.window.across, at.window.down])
        expect(at.panel.bottom - at.panel.top, `${width} px`).toBeLessThanOrEqual(at.window.down * 0.45 + 1)
      } else {
        // Half the gap from the page, whose words end before it, to where the frame does.
        expect([at.panel.start, at.panel.end], `${width} px`).toEqual([at.main.end + 20, at.frame.end])
        expect(at.words.end, `${width} px`).toBeLessThanOrEqual(at.main.end)
        expect(at.panel.end - at.panel.start, `${width} px`).toBe(300)
        // All that it holds is in the window, with the header over it too.
        const last = await panel(page).getByRole('button', { name: 'Post Reply' }).boundingBox()
        expect(last!.y + last!.height, `${width} px`).toBeLessThanOrEqual(at.window.down)
      }
    }
  })
}

test('the column is kept from the first paint, so the text is as wide with the panel shut as with it open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  const { width } = (await page.locator('main article').boundingBox())!
  // The window less its scrollbar's room, the margins, two columns of 240 px and the gaps, and what the buttons beside the words lack in the last.
  const across = () => page.evaluate(() => Math.round(document.body.getBoundingClientRect().width))
  expect(Math.round(width)).toBe((await across()) - 640 - 32)
  // From 1440 px of room it is all of a text page's 48 rem.
  await page.setViewportSize({ width: 1500, height: 800 })
  await expect.poll(async () => Math.round((await page.locator('main article').boundingBox())!.width)).toBe(768)
})

test('on a page that keeps no column for it, it lies over the end of the page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  // As with `panelArea={false}`, or a page with nothing to comment on.
  await page.evaluate(() => document.querySelector('[data-fgd-panel-area]')!.removeAttribute('data-fgd-panel-area'))
  const before = await places(page)
  await threadOn(page, 'Section 3').click()
  const at = await frame(page)
  expect(at.main.end).toBe(at.window.across - 40)
  expect([at.panel.start, at.panel.end]).toEqual([at.frame.end - 300, at.frame.end])
  expect(await places(page)).toEqual(before)
})

test('from 1440 px it has the column of the contents, which take the sidebar’s until it is shut', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 800 })
  await open(page)
  const contents = page.getByRole('navigation', { name: 'Contents' })
  const pages = page.getByRole('navigation', { name: 'Garden' })
  const [at, sidebar, before] = [await contents.boundingBox(), await pages.boundingBox(), await places(page)]
  const open3 = () => threadOn(page, 'Section 3').click()
  for (const [take, giveBack] of [
    [open3, () => page.keyboard.press('Escape')],
    [() => all(page).click(), () => all(page).click()],
  ]) {
    await take()
    await expect(pages).toBeHidden()
    await expect(contents).toBeVisible()
    const now = (await contents.boundingBox())!
    expect([now.x, now.y]).toEqual([sidebar!.x, sidebar!.y])
    expect(await places(page)).toEqual(before)
    await giveBack()
    await expect(pages).toBeVisible()
    expect(await contents.boundingBox()).toEqual(at)
  }
})

/** The button that shows every comment, and the notes it shows. */
const all = (page: Page) => page.getByRole('button', { name: 'All Comments' })
const noteOf = (page: Page, author: string) => page.locator('[data-fgd-note]').filter({ hasText: author })

/** Whose note is seen where a point of one note is. */
const onTopAt = (note: Locator, down: number) =>
  note.evaluate((element, y) => {
    const { left, top, width } = element.getBoundingClientRect()
    return document.elementFromPoint(left + width / 2, top + y)?.closest('[data-fgd-note]')?.getAttribute('data-fgd-note')
  }, down)

for (const dir of ['ltr', 'rtl'] as const) {
  test(`every comment stands beside its paragraph, in the column kept for a panel, ${dir}`, async ({ page }) => {
    for (const width of [1280, 1440, 1700]) {
      await page.setViewportSize({ width, height: 1000 })
      await open(page, dir)
      const [before, button] = [await places(page), await all(page).boundingBox()]
      await all(page).click()
      expect(await places(page), `${width} px: no word has moved`).toEqual(before)
      expect((await all(page).boundingBox())!.width, `${width} px: as wide pressed as not`).toBe(button!.width)
      const at = await page.evaluate(() => {
        const rtl = getComputedStyle(document.documentElement).direction === 'rtl'
        const { left, right } = document.querySelector('[data-fgd-panel-area]')!.getBoundingClientRect()
        const body = document.body.getBoundingClientRect()
        return {
          notes: [...document.querySelectorAll('[data-fgd-margin-notes]')].map((note) => {
            const box = note.getBoundingClientRect()
            return [rtl ? left - box.right : box.left - right, box.width, box.top - note.parentElement!.getBoundingClientRect().top].map(Math.round)
          }),
          past: [...document.querySelectorAll('[data-fgd-note]')].some((note) => note.getBoundingClientRect().right > body.right || note.getBoundingClientRect().left < body.left),
        }
      })
      // After the buttons, 52 px, and half the gap, which is where the contents' column begins.
      expect(at, `${width} px`).toEqual({ notes: [[72, 240, 0], [72, 240, 0], [72, 240, 0]], past: false })
    }
  })
}

test('notes that lie on each other come to the front one by one: by a press on one, on its words, or on the count', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await open(page)
  await all(page).click()
  const [ana, nora] = [noteOf(page, 'Ana Díaz'), noteOf(page, 'Nora Kim')]
  const words = (id: string) => page.locator(`mark[data-fgd-marks="${id}"]`).first()
  // How far down the first the second begins; and it is on top of it there.
  const lap = (await nora.boundingBox())!.y - (await ana.boundingBox())!.y + 10
  expect(lap).toBeLessThan((await ana.boundingBox())!.height)
  expect(await onTopAt(ana, lap)).toBe('comment-remote')

  await ana.click({ position: { x: 100, y: 20 } })
  expect(await onTopAt(ana, lap)).toBe('comment-notice')
  const deep = await words('comment-notice').evaluate((mark) => getComputedStyle(mark).backgroundColor)
  await expect(words('comment-remote')).not.toHaveCSS('background-color', deep)

  // Its words, or the count beside them, as the panel is opened where there are no notes.
  await words('comment-remote').click({ position: { x: 20, y: 8 } })
  expect(await onTopAt(ana, lap)).toBe('comment-remote')
  await expect(words('comment-remote')).toHaveCSS('background-color', deep)
  await expect(words('comment-notice')).not.toHaveCSS('background-color', deep)
  await threadOn(page, 'Section 3').click()
  await expect(ana).toBeFocused()
  expect(await onTopAt(ana, lap)).toBe('comment-notice')
  await expect(panel(page)).toBeHidden()

  // It stays there once somebody goes on to something else, and its words are not left lit once it is gone.
  await page.getByRole('heading', { level: 1 }).click()
  expect(await onTopAt(ana, lap)).toBe('comment-notice')
  await all(page).click()
  await expect(ana).toHaveCount(0)
  await expect(words('comment-notice')).not.toHaveCSS('background-color', deep)
})

test('a note is reached and brought to the front by keyboard, and opens its thread in the panel and takes focus back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await open(page)
  await all(page).focus()
  await page.keyboard.press('Enter')
  await expect(all(page)).toHaveAttribute('aria-pressed', 'true')
  await threadOn(page, 'Section 3').focus()
  await page.keyboard.press('Tab')
  const answers = page.getByRole('group', { name: 'Comments on Section 3' }).getByRole('button', { name: '1 Reply' })
  await expect(answers).toBeFocused()
  expect(await onTopAt(noteOf(page, 'Ana Díaz'), 100)).toBe('comment-notice')
  await page.keyboard.press('Enter')
  await expect(panel(page)).toContainText('Maya Ortiz')
  // Under the panel nothing is left to tab to.
  await expect(page.getByRole('group', { name: /^Comments on/ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect(answers).toBeFocused()
})

test('on a window with no column for them there is no button, and a comment is read in the panel', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await open(page)
  await all(page).click()
  await expect(noteOf(page, 'Ana Díaz')).toBeVisible()
  // Made narrower with every comment showing.
  await page.setViewportSize({ width: 1279, height: 900 })
  await expect(all(page)).toBeHidden()
  await expect(noteOf(page, 'Ana Díaz')).toBeHidden()
  await threadOn(page, 'Section 3').click()
  await expect(panel(page)).toContainText('Ana Díaz')
  await page.keyboard.press('Escape')
  await expect(page.locator('#article-4-3 [data-add]')).toBeFocused()
})

test('what it holds can be read to its end in a low window, under the header', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 })
  await open(page)
  await threadOn(page, 'Section 3').focus()
  await page.keyboard.press('Enter')
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  const post = panel(page).getByRole('button', { name: 'Post Reply' })
  await expect(post).not.toBeInViewport()
  await post.evaluate((button) => {
    let box = button.parentElement!
    while (box.scrollHeight <= box.clientHeight || !/auto/.test(getComputedStyle(box).overflowY)) box = box.parentElement!
    box.scrollTop = box.scrollHeight
  })
  await expect(post).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('beside the page it stays as the page scrolls, and goes with a page that ends', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 })
  await open(page)
  await threadOn(page, 'Section 3').click()
  await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }))
  await expect.poll(async () => (await frame(page)).panel.top).toBe(0)
  expect((await frame(page)).panel.bottom).toBe(700)
})

test('words somebody selects are commented on, by mouse, and are marked from then on', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  await selectWords(page, 'at least', 'quarterly')
  await page.getByRole('button', { name: 'Comment', exact: true }).click()
  await expect(panel(page)).toHaveAccessibleName('New comment')
  await expect(panel(page).getByText('On “at least quarterly”')).toBeVisible()
  await expect(panel(page).getByRole('textbox', { name: 'Your comment' })).toBeFocused()

  await page.keyboard.type('Quarterly is enough.')
  await panel(page).getByRole('button', { name: 'Post Comment' }).click()
  await expect(panel(page)).toHaveAccessibleName('Comment')
  await expect(panel(page).getByText('Quarterly is enough.')).toBeVisible()
  await expect(panel(page)).toBeFocused()
  const mark = page.locator('#article-4-1 mark')
  await expect(mark).toHaveText('Commented: at least quarterly')

  // An answer, in the same place.
  await panel(page).getByRole('textbox', { name: 'Your reply' }).fill('Agreed.')
  await panel(page).getByRole('button', { name: 'Post Reply' }).click()
  await expect(panel(page).getByText('Agreed.')).toBeVisible()
  await expect(panel(page).getByRole('textbox', { name: 'Your reply' })).toHaveValue('')

  // The server has them now, so the page comes with them, and a press on the words says them again.
  await page.reload()
  await page.waitForLoadState('networkidle')
  await expect(mark).toHaveText('Commented: at least quarterly')
  const { start } = await wordsAt(page, 'at least quarterly')
  await page.mouse.click(start.x, start.y)
  await expect(panel(page).getByText('Agreed.')).toBeVisible()
  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('closed while a comment posts, the panel stays shut, and takes no focus', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  let go = () => {}
  const held = new Promise<void>((resolve) => (go = resolve))
  await page.route('**/*', async (request) => {
    if (request.request().method() === 'POST') await held
    await request.continue()
  })
  const beside = page.locator('#article-4-2').getByRole('link', { name: 'Comment on Section 2', exact: true })
  await beside.click()
  await panel(page).getByRole('textbox', { name: 'Your comment' }).fill('Is that three of five?')
  await panel(page).getByRole('button', { name: 'Post Comment' }).click()
  await panel(page).getByRole('button', { name: 'Close' }).click()
  await expect(panel(page)).toHaveCount(0)
  await expect(beside).toBeFocused()
  go()
  await expect(threadOn(page, 'Section 2')).toBeVisible()
  await expect(panel(page)).toHaveCount(0)
  await expect(beside).toBeFocused()
  // What was posted isn't there to be posted again.
  await beside.click()
  await expect(panel(page).getByRole('textbox', { name: 'Your comment' })).toHaveValue('')
})

test('all of it by keyboard alone, from the button beside a paragraph and back to it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  const beside = page.locator('#article-4-2').getByRole('link', { name: 'Comment on Section 2', exact: true })
  await beside.focus()
  await page.keyboard.press('Enter')
  await expect(panel(page).getByRole('textbox', { name: 'Your comment' })).toBeFocused()
  await page.keyboard.type('Is that three of five?')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(panel(page).getByText('Is that three of five?')).toBeVisible()
  await expect(panel(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(beside).toBeFocused()
  // And what was said is there from beside it as well.
  await expect(threadOn(page, 'Section 2')).toBeVisible()
})

test('Escape goes to what is open last: the contents’ list, then the panel', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 })
  await open(page)
  await threadOn(page, 'Section 3').click()
  await page.getByRole('main').getByRole('button', { name: /Contents/ }).click()
  const list = page.getByRole('link', { name: 'What people said' })
  await expect(list).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  await expect(panel(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
})

test('Escape from the toolbar goes back to the text, and leaves the panel open', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await open(page)
  await threadOn(page, 'Section 3').click()
  await selectWords(page, 'constitutes a quorum')
  await expect(page.getByRole('button', { name: 'Comment', exact: true })).toBeEnabled()
  await page.keyboard.press('Alt+F10')
  await expect(page.getByRole('button', { name: 'Comment', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Comment', exact: true })).not.toBeFocused()
  await expect(panel(page)).toBeVisible()
})

test.describe('on a phone', () => {
  test.use({ viewport: devices['Pixel 7'].viewport, hasTouch: true, isMobile: true })

  test('the words it is about are brought clear of it', async ({ page }) => {
    await open(page)
    // The mark is at the window's foot, where the panel comes.
    const mark = page.locator('#article-4-3 mark').first()
    await mark.evaluate((element) => window.scrollTo({ top: element.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 10, behavior: 'instant' }))
    await threadOn(page, 'Section 3').tap()
    await expect(panel(page)).toBeVisible()
    const clear = async () => {
      const [words, over] = await Promise.all([
        page.locator('#article-4-3 mark').evaluateAll((marks) => Math.max(...marks.map((one) => one.getBoundingClientRect().bottom))),
        panel(page).evaluate((element) => element.getBoundingClientRect().top),
      ])
      return over - words
    }
    await expect.poll(clear).toBeGreaterThanOrEqual(15)
    // No further than that.
    expect(await clear()).toBeLessThanOrEqual(18)
  })

  test('words selected while it is open have their bar on top of it, and take its place', async ({ page }) => {
    await open(page)
    await threadOn(page, 'Section 3').tap()
    await expect(panel(page)).toBeVisible()
    await selectByTouch(page, 'constitutes a quorum')
    const bar = page.getByRole('toolbar', { name: 'Selected words' }).locator('xpath=..')
    await expect(bar).toBeVisible()
    const [over, under] = await Promise.all([bar, panel(page)].map((element) => element.evaluate((node) => [node.getBoundingClientRect().top, node.getBoundingClientRect().bottom].map(Math.round))))
    expect(over[1]).toBe(under[0])
    // A toast would stand on both.
    expect(await page.evaluate(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--fgd-docked-foot')))).toBe(under[1] - over[0])
    await page.getByRole('button', { name: 'Comment', exact: true }).tap()
    await expect(panel(page)).toHaveAccessibleName('New comment')
    await expect(panel(page).getByText('On “constitutes a quorum”')).toBeVisible()
  })
})

test.describe('on a phone, in Chrome', () => {
  test.use({ viewport: devices['Pixel 7'].viewport, hasTouch: true, isMobile: true })

  /** How far an element ends over the window's foot. */
  const under = (target: Locator) => target.evaluate((element) => Math.round(window.innerHeight - element.getBoundingClientRect().bottom))

  test('all that is docked stands on Touch to Search, and comes down as somebody writes', async ({ page }) => {
    await asChromeOnAndroid(page)
    await open(page)
    await threadOn(page, 'Section 3').tap()
    await expect(panel(page)).toBeVisible()
    expect(await under(panel(page))).toBe(0)

    await selectByTouch(page, 'constitutes a quorum')
    const bar = page.getByRole('toolbar', { name: 'Selected words' }).locator('xpath=..')
    await expect(bar).toBeVisible()
    expect(await under(panel(page))).toBe(TOUCH_TO_SEARCH)
    const [over, on] = await Promise.all([bar, panel(page)].map((element) => element.evaluate((node) => [node.getBoundingClientRect().top, node.getBoundingClientRect().bottom].map(Math.round))))
    expect(over[1]).toBe(on[0])
    expect(await page.evaluate(() => Number.parseFloat(document.documentElement.style.getPropertyValue('--fgd-docked-foot')))).toBe(on[1] - over[0] + TOUCH_TO_SEARCH)

    // The browser drops the words, and its bar with them, as focus goes to the box.
    await page.getByRole('button', { name: 'Comment', exact: true }).tap()
    await expect(panel(page)).toHaveAccessibleName('New comment')
    await expect(panel(page).getByRole('textbox')).toBeFocused()
    expect(await under(panel(page))).toBe(0)
  })

  test('words in the panel stay under the finger that selects them', async ({ page }) => {
    await asChromeOnAndroid(page)
    await open(page)
    await threadOn(page, 'Section 3').tap()
    const words = panel(page).locator('p').last()
    await expect(words).toBeVisible()
    const select = () => words.evaluate((element) => document.getSelection()!.selectAllChildren(element))
    const client = await page.context().newCDPSession(page)
    const { x, y } = (await words.boundingBox())!
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x + 10, y: y + 10 }] })
    await select()
    await page.waitForTimeout(300)
    expect(await under(panel(page))).toBe(0)
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    // As the phone leaves it, once the finger has lifted.
    await select()
    await expect.poll(() => under(panel(page))).toBe(TOUCH_TO_SEARCH)
  })

  test('a tap on marked words is no search: Chrome passes over what can have focus', async ({ page }) => {
    await open(page)
    await expect(page.locator('#article-4-3 mark').first()).toHaveAttribute('tabindex', '-1')
  })
})

for (const width of [360, 820, 1280]) {
  test(`what stands beside a paragraph hangs in the page's margin, the count under the way to comment, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await open(page)
    const at = await page.locator('#article-4-3').evaluate((row) => {
      const [words, aside] = [...row.children].map((element) => element.getBoundingClientRect())
      const icons = [...row.children[1].querySelectorAll('svg')].map((icon) => icon.getBoundingClientRect())
      const page = row.closest('[data-fgd-panel-area]')!.getBoundingClientRect()
      return { words: words.right, aside: [aside.left, aside.right], icons: icons.map(({ left, top }) => [Math.round(left), Math.round(top)]), end: page.right }
    })
    // Its room begins where the words end. On a phone that is the page's margin, and what that has not; from 768 px all of it is past the page.
    const margin = { 360: 24, 820: 52, 1280: 52 }[width]!
    expect(at.aside[0]).toBeCloseTo(at.words, 0)
    expect(at.aside[1]).toBeCloseTo(at.end + margin, 0)
    expect(at.end - at.words).toBeCloseTo(52 - margin, 0)
    // One under the other, in line.
    expect(at.icons).toHaveLength(2)
    expect(at.icons[1][0]).toBe(at.icons[0][0])
    expect(at.icons[1][1] - at.icons[0][1]).toBeGreaterThanOrEqual(32)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
}

test('from 768 px the headings and the lines end where the words do, and only the buttons are past that', async ({ page }) => {
  const ends = () =>
    page.evaluate(() => {
      const end = (element: Element) => Math.round(element.getBoundingClientRect().right)
      const row = document.querySelector('[data-fgd-text-toolbar]')!
      // The line under the toolbar: its edge, or one drawn in it while it is over what hangs in the margin.
      const line = getComputedStyle(row, '::after')
      const contents = [...document.querySelectorAll('main nav button')].filter((one) => one.checkVisibility())
      const place = document.querySelector('#article-4-3')!
      return {
        ends: [...document.querySelectorAll('h1, h2'), place.children[0], ...contents].map(end).concat(line.content === 'none' ? end(row) : end(row) - parseFloat(line.right)),
        buttons: end(place.children[1]),
        row: end(row),
        window: document.body.getBoundingClientRect().right,
      }
    })
  for (const width of [768, 820, 1100, 1280, 1440, 1700]) {
    await page.setViewportSize({ width, height: 844 })
    await open(page)
    const rest = await ends()
    expect(new Set(rest.ends).size, `${width} px: ${rest.ends}`).toBe(1)
    expect(rest.buttons, `${width} px`).toBe(rest.ends[0] + 52)
    expect(rest.buttons, `${width} px`).toBeLessThanOrEqual(rest.window)
    await selectWords(page, 'A majority', 'directors in')
    await expect(page.locator('[data-fgd-text-toolbar="active"]')).toBeAttached()
    // The row covers the buttons as they go under it, and its line is no longer than before.
    expect(await ends(), `${width} px, with words selected`).toEqual({ ...rest, row: rest.buttons })
  }
})

test('in large text on a phone the box to write in is seen as the panel opens, and all of the panel can be read', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const client = await page.context().newCDPSession(page)
  await client.send('Page.setFontSizes', { fontSizes: { standard: 48, fixed: 39 } })
  await open(page)
  const scrolled = async () => page.evaluate(() => window.scrollY)
  await page.locator('#article-4-4 [data-add]').click()
  const box = panel(page).getByRole('textbox', { name: 'Your comment' })
  await expect(box).toBeFocused()
  // Its top at the least: three lines this large are more than there is.
  const [field, over] = await Promise.all([box, panel(page)].map((element) => element.evaluate((node) => node.getBoundingClientRect())))
  expect(field.top).toBeGreaterThanOrEqual(over.top)
  expect(field.top).toBeLessThan(844 - 100)
  // The panel was scrolled for that, and not the page under it.
  const before = await scrolled()
  await panel(page).getByRole('button', { name: 'Post Comment' }).focus()
  await expect(panel(page).getByRole('button', { name: 'Post Comment' })).toBeInViewport()
  expect(await scrolled()).toBe(before)
  // Nothing in it is wider than it is.
  expect(await panel(page).evaluate((node) => [...node.querySelectorAll('*')].filter((one) => one.checkVisibility() && one.getBoundingClientRect().right > node.getBoundingClientRect().right + 1).length)).toBe(0)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the button beside a paragraph is a link to a form, and what is posted is in the text', async ({ page }) => {
    await page.goto(route)
    // What was said before is marked, and in the list the count goes to.
    await expect(page.locator('#article-4-3 mark').first()).toBeVisible()
    await threadOn(page, 'Section 3').click()
    await expect(page.locator('#comment-notice')).toBeInViewport()
    await expect(page.getByText('To comment on a paragraph, use the button beside it.')).toBeVisible()
    await expect(page.getByRole('toolbar')).toHaveCount(0)

    await page.locator('#article-6-2').getByRole('link', { name: 'Comment on Section 2', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Comment on Section 2')
    await expect(page.locator('main [data-fgd-paragraph]')).toContainText('Section 2. Water. Members water by hand')
    await page.getByRole('textbox', { name: 'Your comment' }).fill('Drip lines need a timer.')
    await page.getByRole('button', { name: 'Post Comment' }).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spring amendment')
    const said = page.getByText('Drip lines need a timer.')
    await expect(said).toBeInViewport()
    await expect(page.locator('#article-6-2 mark').first()).toBeVisible()
    await expect(page.locator('#article-6-2').getByRole('link', { name: 'One comment on Section 2' })).toBeVisible()
  })

  test('a comment is answered under what people said', async ({ page }) => {
    await page.goto(route)
    const thread = page.getByRole('listitem').filter({ has: page.locator('#comment-hours') }).or(page.locator('#comment-hours'))
    await thread.getByRole('textbox', { name: 'Your reply' }).last().fill('The Treasurer does.')
    await thread.getByRole('button', { name: 'Post Reply' }).last().click()
    await expect(page.locator('#comment-hours').getByText('The Treasurer does.')).toBeInViewport()
  })
})

for (const width of [390, 1280]) {
  test(`nothing moves as the page hydrates, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    let go = () => {}
    const held = new Promise<void>((resolve) => (go = resolve))
    await page.route(/\.js(\?|$)/, async (request) => {
      await held
      await request.continue()
    })
    await page.goto(route, { waitUntil: 'commit' })
    await page.locator('#said').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const before = await places(page)
    go()
    await page.waitForLoadState('networkidle')
    await threadOn(page, 'Section 3').click()
    await expect(panel(page)).toBeVisible()
    expect(await places(page)).toEqual(before)
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280, 1440]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 844 }, colorScheme, contextOptions: { reducedMotion: 'reduce' } })

      test('review matches its screenshots', { tag: '@screenshot' }, async ({ page }) => {
        await open(page)
        await expect(page).toHaveScreenshot(`review-${width}-${colorScheme}.png`)
        await threadOn(page, 'Section 3').click()
        await expect(panel(page)).toBeVisible()
        await expect(page).toHaveScreenshot(`review-open-${width}-${colorScheme}.png`)
        if (width < 1280) return
        await page.keyboard.press('Escape')
        await all(page).click()
        await threadOn(page, 'Section 3').click()
        await expect(page).toHaveScreenshot(`review-all-${width}-${colorScheme}.png`)
      })
    })
  }
}
