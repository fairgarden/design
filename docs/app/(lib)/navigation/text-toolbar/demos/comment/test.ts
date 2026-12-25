import path from 'node:path'
import { devices, test, expect, type Page } from '@playwright/test'
import { asChromeOnAndroid, selectByTouch, selectWords, TOUCH_TO_SEARCH } from '../../../../../selecting'
import { wordsOverTools } from '../../../../../text-scale/checks'

const route = `/preview${path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')}`

const comment = (page: Page) => page.getByRole('button', { name: 'Comment', exact: true })
const row = (page: Page) => page.locator('[data-fgd-text-toolbar]')
/** Where the page's words are, which nothing here may move. */
const places = (page: Page) =>
  page.locator('[data-fgd-paragraph]').evaluateAll((paragraphs) => paragraphs.map((paragraph) => paragraph.getBoundingClientRect().top + window.scrollY))

async function open(page: Page) {
  await page.goto(route)
  await page.waitForLoadState('networkidle')
}

test.describe('on a wide window', () => {
  test.use({ viewport: { width: 1280, height: 420 } })

  test('the row is there at rest with its button off, and nothing moves when words are selected', async ({ page }) => {
    await open(page)
    await expect(comment(page)).toBeVisible()
    await expect(comment(page)).toBeDisabled()
    await expect(page.getByText('Select words to comment on them.')).toBeVisible()
    const [before, tall] = [await places(page), (await row(page).boundingBox())!.height]

    await selectWords(page, 'closes the shed')
    await expect(comment(page)).toBeEnabled()
    await expect(page.getByText('Select words to comment on them.')).toBeHidden()
    // Read out as it comes, from a region that was there before.
    await expect(page.getByRole('status').first()).toHaveText('You can comment on what you selected.')
    expect(await places(page)).toEqual(before)
    expect((await row(page).boundingBox())!.height).toBe(tall)

    await comment(page).click()
    await expect(page.getByText('A comment on “closes the shed”')).toBeVisible()
    // The press left the words selected, so another tool could have them; and so does one beside the button.
    await page.getByText('You can comment on what you selected.').last().click()
    await page.waitForTimeout(400)
    expect(await page.evaluate(() => document.getSelection()!.toString())).toBe('closes the shed')
    await expect(comment(page)).toBeEnabled()
  })

  test('it is at the top of the window while words are selected, and scrolls away with the text at rest', async ({ page }) => {
    await open(page)
    const top = async () => Math.round((await row(page).boundingBox())!.y)
    const start = await top()
    expect(start).toBeGreaterThan(0)
    await page.evaluate((by) => window.scrollTo({ top: by, behavior: 'instant' }), start + 60)
    await expect.poll(top).toBe(-60)
    await selectWords(page, 'Only plant matter')
    await expect.poll(top).toBe(0)
    await expect(comment(page)).toBeInViewport()
    // Over the text that passes under it, and as wide as that.
    expect(await page.evaluate(() => document.elementFromPoint(300, 20)?.closest('[data-fgd-text-toolbar]') != null)).toBe(true)

    await page.mouse.click(5, 400)
    await expect.poll(top).toBe(-60)
  })

  test('by keyboard, Alt+F10 goes to it and Escape back, with the words still selected', async ({ page }) => {
    await open(page)
    // With nothing selected it is no way in.
    await page.keyboard.press('Alt+F10')
    await expect(comment(page)).not.toBeFocused()

    await selectWords(page, 'locks the gate')
    await expect(comment(page)).toBeEnabled()
    await page.keyboard.press('Alt+F10')
    await expect(comment(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(comment(page)).not.toBeFocused()
    expect(await page.evaluate(() => document.getSelection()!.toString())).toBe('locks the gate')

    await page.keyboard.press('Alt+F10')
    await page.keyboard.press('Enter')
    await expect(page.getByText('A comment on “locks the gate”')).toBeVisible()
  })

  test('too much is said, and turns the button off', async ({ page }) => {
    await open(page)
    await selectWords(page, 'Members water', 'closes the shed')
    await expect(page.getByRole('status').first()).toHaveText('That is too much. Select two rules or fewer.')
    await expect(comment(page)).toBeDisabled()
  })
})

test('words selected at the top of the window are brought clear of the row that comes over them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  // Room to scroll, under a text shorter than the window.
  await page.addStyleTag({ content: 'body::before, body::after { content: ""; display: block; block-size: 100vh }' })
  const first = page.locator('[data-fgd-paragraph="1"]')
  const scrollTo = (at: number) => first.evaluate((paragraph, down) => window.scrollTo({ top: paragraph.getBoundingClientRect().top + window.scrollY - down, behavior: 'instant' }), at)
  const scrolled = () => page.evaluate(() => window.scrollY)
  await scrollTo(8)
  await selectWords(page, 'Dues are')
  await expect(comment(page)).toBeEnabled()
  const gap = async () => {
    const [text, over] = await Promise.all([first, row(page)].map((element) => element.evaluate((node) => node.getBoundingClientRect())))
    return Math.round(text.top - over.bottom)
  }
  await expect.poll(gap).toBeGreaterThanOrEqual(10)
  expect(await gap()).toBeLessThanOrEqual(24)

  // Where it doesn't reach, the page stays where it is: even as the row comes from being half scrolled away.
  await page.mouse.click(5, 500)
  await expect(comment(page)).toBeDisabled()
  await scrollTo(90)
  expect((await row(page).boundingBox())!.y).toBeLessThan(0)
  let before = await scrolled()
  await selectWords(page, 'Dues are')
  await expect(comment(page)).toBeEnabled()
  await page.waitForTimeout(300)
  expect(await scrolled()).toBe(before)

  // Of words that begin over the window, somebody has seen the start: the page stays for them too, with their last line in sight.
  await page.mouse.click(5, 500)
  await scrollTo(-6)
  before = await scrolled()
  const upTo = (last: number) =>
    page.evaluate((index) => {
      const [one, other] = [0, index].map((at) => document.querySelector(`[data-fgd-paragraph="${at}"]`)!.firstChild!)
      document.getSelection()!.setBaseAndExtent(one, 0, other, 10)
    }, last)
  await upTo(3)
  await expect(page.getByRole('status').first()).toHaveText('That is too much. Select two rules or fewer.')
  await page.waitForTimeout(300)
  expect(await scrolled()).toBe(before)
  // Which is brought clear, where the row would cover it.
  await page.mouse.click(5, 500)
  await expect(page.getByText('Select words to comment on them.')).toBeVisible()
  await scrollTo(-6)
  await upTo(2)
  const last = () => page.locator('[data-fgd-paragraph="2"]').evaluate((paragraph) => Math.round(paragraph.getBoundingClientRect().top) - 57)
  await expect.poll(last).toBeGreaterThanOrEqual(10)
  expect(await last()).toBeLessThanOrEqual(24)
})

for (const [width, text] of [[768, 16], [768, 24], [768, 32], [820, 32], [1100, 32]] as const) {
  test(`at ${width} px in text of ${text} px the row is as tall with words selected as without, and nothing lies over its tools`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    const client = await page.context().newCDPSession(page)
    await client.send('Page.setFontSizes', { fontSizes: { standard: text, fixed: Math.round(text * 0.8) } })
    for (const demo of [route, route.replace(/comment$/, 'several')]) {
      await page.goto(demo)
      await page.waitForLoadState('networkidle')
      const tall = async () => (await row(page).boundingBox())!.height
      const before = await tall()
      expect(await wordsOverTools(page.locator('body'))).toEqual([])
      // Beside the tools, or under them: never squeezed to a word a line.
      const beside = await page.getByText(/^Select words to/).evaluate((hint) => hint.getBoundingClientRect().width)
      expect(beside).toBeGreaterThanOrEqual(10 * text - 1)
      await selectByTouch(page, 'Members')
      await expect(comment(page)).toBeEnabled()
      expect(await tall()).toBe(before)
      expect(await wordsOverTools(page.locator('body'))).toEqual([])
    }
  })
}

test.describe('on a phone', () => {
  test.use({ viewport: devices['Pixel 7'].viewport, hasTouch: true, isMobile: true })

  test('it comes to the foot of the window once words are selected, over the page', async ({ page }) => {
    await open(page)
    // At rest there is the hint, and no toolbar to see, to hear of or to tab to.
    await expect(page.getByText('Select words to comment on them.')).toBeVisible()
    await expect(page.getByRole('toolbar')).toHaveCount(0)
    const before = await places(page)

    await selectByTouch(page, 'closes the shed')
    const bar = page.getByRole('toolbar', { name: 'Selected words' })
    await expect(bar).toBeVisible()
    const box = await bar.locator('xpath=..').evaluate(async (element) => {
      await Promise.all(element.getAnimations().map((animation) => animation.finished))
      const { left, right, bottom, height } = element.getBoundingClientRect()
      return { left, right, bottom, height, window: [document.documentElement.clientWidth, window.innerHeight] }
    })
    expect([box.left, box.right, box.bottom]).toEqual([0, box.window[0], box.window[1]])
    expect(box.height).toBeGreaterThanOrEqual(56)
    expect(await places(page)).toEqual(before)
    await expect(page.getByText('Select words to comment on them.')).toBeVisible()

    await comment(page).tap()
    await expect(page.getByText('A comment on “closes the shed”')).toBeVisible()
    await page.evaluate(() => document.getSelection()!.removeAllRanges())
    await expect(bar).toHaveCount(0)
  })

  test('in Chrome on Android it stands clear of Touch to Search, and goes without dropping', async ({ page }) => {
    await asChromeOnAndroid(page)
    await open(page)
    const before = await places(page)
    await selectByTouch(page, 'closes the shed')
    const bar = page.getByRole('toolbar', { name: 'Selected words' }).locator('xpath=..')
    await expect(bar).toBeVisible()
    const under = () => bar.evaluate((element) => Math.round(window.innerHeight - element.getBoundingClientRect().bottom))
    expect(await under()).toBe(TOUCH_TO_SEARCH)
    expect(await places(page)).toEqual(before)

    // Where it was for as long as any of it is seen, and nothing is left on the page after.
    const seen = await bar.evaluate(async (element) => {
      const at = new Set<number>()
      document.getSelection()!.removeAllRanges()
      const start = performance.now()
      while (performance.now() - start < 1500) {
        await new Promise(requestAnimationFrame)
        if (getComputedStyle(element).visibility === 'visible') at.add(Math.round(window.innerHeight - element.getBoundingClientRect().bottom))
      }
      return [...at]
    })
    expect(seen).toEqual([TOUCH_TO_SEARCH])
    expect(await page.evaluate(() => document.documentElement.style.cssText)).not.toContain('docked')
  })

  test('words at the very foot of the window are brought clear of the bar that comes for them', async ({ page }) => {
    await open(page)
    const words = page.locator('[data-fgd-paragraph="3"]')
    // The page is short: with a window's height over it, the last line can be at the foot.
    await page.addStyleTag({ content: 'body::before { content: ""; display: block; block-size: 100vh }' })
    await words.evaluate((paragraph) => window.scrollTo({ top: paragraph.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, behavior: 'instant' }))
    await selectByTouch(page, 'the lids stay shut')
    const bar = page.getByRole('toolbar', { name: 'Selected words' }).locator('xpath=..')
    await expect(bar).toBeVisible()
    const room = async () => {
      const [text, over] = await Promise.all([words, bar].map((element) => element.evaluate((node) => node.getBoundingClientRect())))
      return over.top - text.bottom
    }
    await expect.poll(room).toBeGreaterThanOrEqual(10)
  })

  test('the button still has the words when the phone drops the selection under the finger', async ({ page }) => {
    await open(page)
    await selectByTouch(page, 'closes the shed')
    await expect(comment(page)).toBeInViewport()
    // By the page's own clock: a slow press, which lasts longer than a selection has to be gone to be let go of.
    await comment(page).evaluate(async (button) => {
      const finger = { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0 }
      button.dispatchEvent(new PointerEvent('pointerdown', finger))
      document.getSelection()!.removeAllRanges()
      await new Promise((resolve) => setTimeout(resolve, 400))
      button.dispatchEvent(new PointerEvent('pointerup', finger))
      ;(button as HTMLElement).click()
    })
    await expect(page.getByText('A comment on “closes the shed”')).toBeVisible()
    // And then it goes.
    await expect(page.getByRole('toolbar')).toHaveCount(0)
  })
})

test.describe('without scripting', () => {
  test.use({ javaScriptEnabled: false })

  test('the other way to do it stands in its place', async ({ page }) => {
    await page.goto(route)
    await expect(page.getByText('To comment on a rule, use the button beside it.')).toBeVisible()
    await expect(page.getByRole('toolbar')).toHaveCount(0)
    await expect(page.getByText('Select words to comment on them.')).toBeHidden()
  })
})

for (const width of [390, 1280]) {
  test(`nothing moves as the page hydrates, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    // The page as it comes, its scripts held back: scripting is on, and none has run.
    let go = () => {}
    const held = new Promise<void>((resolve) => (go = resolve))
    await page.route(/\.js(\?|$)/, async (request) => {
      await held
      await request.continue()
    })
    await page.goto(route, { waitUntil: 'commit' })
    await page.locator('[data-fgd-paragraph="3"]').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const before = await places(page)
    go()
    await page.waitForLoadState('networkidle')
    await selectByTouch(page, 'closes the shed')
    await expect(comment(page)).toBeEnabled()
    expect(await places(page)).toEqual(before)
  })
}
