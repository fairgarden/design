import { expect, test, type Locator, type Page } from '@playwright/test'
import { turnRightToLeft } from '../rtl/mirror'
import { asChromeOnAndroid, selectByTouch, TOUCH_TO_SEARCH } from '../selecting'

/*
 * What reaches the foot of a phone's screen keeps its own gap above the
 * device's gesture bar [D272]: a dialog's sheet, the navigation drawer's, a
 * toast, a docked panel and the bar for selected words. What reaches its sides, on a phone held sideways, keeps clear of
 * the camera in either writing direction. The insets are Chromium's own
 * emulation of them.
 */
test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })

async function preview(page: Page, route: string): Promise<Locator> {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

/** The device's own areas over the screen: `bottom` now, `bottomMax` once the browser's strip has slid away. */
async function insets(page: Page, areas: Partial<Record<'left' | 'right' | 'bottom' | 'bottomMax', number>>) {
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: areas } as never)
}

/** From an element's foot to the screen's. */
function gap(target: Locator) {
  return target.evaluate((element) => Math.round(window.innerHeight - element.getBoundingClientRect().bottom))
}

/** Each opens its surface: the lowest thing in it, and what reaches the screen's sides and pads itself by them. */
const surfaces: { what: string; route: string; open: (page: Page, demo: Locator) => Promise<Locator>; padded: (page: Page) => Locator }[] = [
  {
    what: 'a dialog’s last action',
    route: '/overlays/dialog/demos/rename',
    open: async (page, demo) => {
      await demo.getByRole('button', { name: 'Rename Trail' }).click()
      return page.getByRole('dialog').getByRole('button', { name: 'Delete Trail' })
    },
    padded: (page) => page.getByRole('dialog'),
  },
  {
    what: 'the drawer’s foot',
    route: '/navigation/nav-drawer/demos/drawer',
    open: async (page, demo) => {
      await demo.getByRole('button', { name: 'Menu' }).click()
      return page.getByRole('dialog').locator('[class*="_footer"]').first()
    },
    padded: (page) => page.getByRole('dialog'),
  },
  {
    what: 'a toast’s actions',
    route: '/feedback/toast/demos/statuses',
    open: async (page, demo) => {
      await demo.getByRole('button', { name: 'Remove Items' }).click()
      return page.getByRole('button', { name: 'Undo' })
    },
    padded: (page) => page.locator('[class*="_base"]', { has: page.getByRole('button', { name: 'Undo' }) }).last(),
  },
  {
    what: 'a docked panel’s actions',
    route: '/overlays/docked-panel/demos/notes',
    open: async (page, demo) => {
      await demo.getByRole('button', { name: 'Notes on Bed 1' }).click()
      return page.getByRole('complementary').getByRole('button', { name: 'Watered Today' })
    },
    padded: (page) => page.getByRole('complementary').locator('[class*="_actions"]').last(),
  },
  {
    what: 'the tools for selected words',
    route: '/navigation/text-toolbar/demos/comment',
    open: async (page, demo) => {
      await selectByTouch(page, 'closes the shed')
      return demo.getByRole('button', { name: 'Comment', exact: true })
    },
    padded: (page) => page.getByRole('toolbar', { name: 'Selected words' }).locator('xpath=..'),
  },
]

test('the selection bar docks above the gesture bar', async ({ page }) => {
  const demo = await preview(page, '/data/filter-bar/demos/members')
  await demo.getByRole('checkbox').first().click()
  const bar = page.locator('[class*="_selection"]').first()
  await expect(bar).toBeVisible()
  // Room above it to scroll through, so it is docked at the screen's foot and not in its own place.
  await bar.evaluate((element) => {
    const room = document.createElement('div')
    room.style.blockSize = '2000px'
    element.before(room)
    window.scrollTo(0, 0)
  })
  const last = bar.locator('button').last()
  const without = await gap(last)
  expect(without).toBeGreaterThanOrEqual(0)
  expect(await gap(bar)).toBe(0)
  await insets(page, { bottom: 24, bottomMax: 24 })
  await expect.poll(() => gap(last)).toBe(without + 24)
  expect(await gap(bar)).toBe(0)
  // Under the browser's own strip it hangs, and what is in it stays.
  await insets(page, { bottom: 0, bottomMax: 24 })
  await expect.poll(() => gap(last)).toBe(without)
  expect(await gap(bar)).toBe(-24)
})

for (const { what, route, open } of surfaces) {
  test(`${what} keeps its gap above the gesture bar`, async ({ page }) => {
    const last = await open(page, await preview(page, route))
    await expect(last).toBeVisible()
    await page.waitForTimeout(600)
    const without = await gap(last)
    expect(without).toBeGreaterThanOrEqual(0)

    await insets(page, { bottom: 24, bottomMax: 24 })
    await expect.poll(() => gap(last)).toBe(without + 24)

    // While the browser's own strip covers the gesture bar nothing is over the page, so nothing moves.
    await insets(page, { bottom: 0, bottomMax: 24 })
    await expect.poll(() => gap(last)).toBe(without)
  })
}

test('a toast on a docked panel is at no edge: it is on the panel, and no taller for the gesture bar', async ({ page }) => {
  const demo = await preview(page, '/overlays/docked-panel/demos/notes')
  await demo.getByRole('button', { name: 'Notes on Bed 1' }).click()
  const panel = page.getByRole('complementary')
  await panel.getByRole('button', { name: 'Watered Today' }).click()
  const toast = page.locator('[class*="_base"]', { has: page.getByText('Watering of Bed 1, tomatoes is noted.') }).last()
  await expect(toast).toBeVisible()
  await page.waitForTimeout(600)
  const at = () => Promise.all([toast.evaluate((element) => [element.getBoundingClientRect().bottom, element.getBoundingClientRect().height]), panel.evaluate((element) => element.getBoundingClientRect().top)])
  const [[foot, tall], top] = await at()
  expect(Math.round(foot)).toBe(Math.round(top))
  for (const bottom of [24, 0]) {
    await insets(page, { bottom, bottomMax: 24 })
    await expect
      .poll(async () => {
        const [[under, height], over] = await at()
        return [Math.round(Math.abs(under - over)), Math.round(Math.abs(height - tall))]
      })
      .toEqual([0, 0])
  }
})

test.describe('over Touch to Search, in Chrome on Android', () => {
  test.beforeEach(({ page }) => asChromeOnAndroid(page))

  /** Some words to select, at the top of the page. */
  const addWords = async (page: Page) => {
    await page.evaluate(() => {
      const line = document.createElement('p')
      line.id = 'words'
      line.textContent = 'Water at dawn'
      document.body.prepend(line)
    })
    return page.locator('#words')
  }

  /** Selects a whole element's words, or lets go of them. */
  const select = (target: Locator, on = true) =>
    target.evaluate((element, select) => (select ? document.getSelection()!.selectAllChildren(element) : document.getSelection()!.removeAllRanges()), on)

  // It is as much taller itself as the gesture bar is: so is what a bar stands clear of.
  const clears = async (page: Page, bar: Locator, words: Locator) => {
    await insets(page, { bottom: 24, bottomMax: 24 })
    await select(words)
    await expect.poll(() => gap(bar)).toBe(TOUCH_TO_SEARCH + 24)
    await insets(page, { bottom: 0, bottomMax: 24 })
    await expect.poll(() => gap(bar)).toBe(TOUCH_TO_SEARCH)
    // And back where it was, hanging under the browser's strip.
    await select(words, false)
    await expect.poll(() => gap(bar)).toBe(-24)
  }

  test('a toast stands on it, and comes down again', async ({ page }) => {
    const demo = await preview(page, '/feedback/toast/demos/statuses')
    await demo.getByRole('button', { name: 'Remove Items' }).click()
    const undo = page.getByRole('button', { name: 'Undo' })
    await expect(undo).toBeVisible()
    await clears(page, page.locator('[class*="_base"]', { has: undo }).last(), await addWords(page))
  })

  test('so does the selection bar, and moves no word of the page', async ({ page }) => {
    const demo = await preview(page, '/data/filter-bar/demos/members')
    await demo.getByRole('checkbox').first().click()
    const bar = page.locator('[class*="_selection"]').first()
    await expect(bar).toBeVisible()
    await bar.evaluate((element) => {
      const room = document.createElement('div')
      room.style.blockSize = '2000px'
      element.before(room)
      window.scrollTo(0, 0)
    })
    const words = await addWords(page)
    const tall = await page.evaluate(() => document.body.scrollHeight)
    await select(words)
    await expect.poll(() => gap(bar)).toBe(TOUCH_TO_SEARCH)
    expect(await page.evaluate(() => document.body.scrollHeight)).toBe(tall)
    await select(words, false)
    await expect.poll(() => gap(bar)).toBe(0)
    await clears(page, bar, words)
  })

  test('and nothing does for words in a box somebody writes in, or for no word at all', async ({ page }) => {
    const demo = await preview(page, '/feedback/toast/demos/statuses')
    await demo.getByRole('button', { name: 'Remove Items' }).click()
    await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
    const room = await page.evaluate(async () => {
      const seen: string[] = []
      for (const [tag, words] of [['div', 'Water at dawn'], ['p', ' – … ']]) {
        const box = document.body.appendChild(document.createElement(tag))
        if (tag === 'div') box.contentEditable = 'true'
        box.textContent = words
        document.getSelection()!.selectAllChildren(box)
        await new Promise((resolve) => setTimeout(resolve, 100))
        seen.push(document.documentElement.style.getPropertyValue('--fgd-docked-browser'))
      }
      return seen
    })
    expect(room).toEqual(['', ''])
  })
})

/** An element's own padding at the screen's left and right. */
const sides = (target: Locator) => target.evaluate((element) => [getComputedStyle(element).paddingLeft, getComputedStyle(element).paddingRight].map(parseFloat))

for (const direction of ['left to right', 'right to left']) {
  test.describe(`at the sides, ${direction}`, () => {
    test.beforeEach(async ({ context }) => {
      if (direction === 'right to left') await turnRightToLeft(context)
    })

    // The camera's side and the other differ, so that one taken for the other shows.
    const clear = async (page: Page, target: Locator) => {
      await expect(target).toBeVisible()
      const [left, right] = (await sides(target)) as [number, number]
      await insets(page, { left: 40, right: 8 })
      await expect.poll(() => sides(target)).toEqual([left + 40, right + 8])
    }

    for (const { what, route, open, padded } of surfaces) {
      test(`the sheet or bar of ${what} keeps clear of the camera`, async ({ page }) => {
        await open(page, await preview(page, route))
        await clear(page, padded(page))
      })
    }

    test('and so does the selection bar', async ({ page }) => {
      const demo = await preview(page, '/data/filter-bar/demos/members')
      await demo.getByRole('checkbox').first().click()
      await clear(page, page.locator('[class*="_selection"]').first())
    })
  })
}
