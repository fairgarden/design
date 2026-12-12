import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

async function openDemo(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // Scope assertions to the Demo's preview surface (a CSS Module class, whose local name is
  // stable across builds), so the code panel never matches.
  return demo.locator('[class*="_preview"]').first()
}

/** Where each row, its title line and the button under them are. */
const places = (page: Page) =>
  page.evaluate(() => {
    const preview = document.querySelector('[class*="_preview"]')!
    const at = (element: Element) => {
      const { top, height } = element.getBoundingClientRect()
      return { top: Math.round(top * 10) / 10, height: Math.round(height * 10) / 10 }
    }
    return {
      rows: [...preview.querySelectorAll('li')].map(at),
      titles: [...preview.querySelectorAll('li h3')].map(at),
      metas: [...preview.querySelectorAll('li p')].map(at),
      button: at(preview.querySelector('button')!),
    }
  })

const reload = (demo: Locator) => demo.getByRole('button', { name: 'Reload' }).click()

for (const width of [1280, 390]) {
  test(`rows load without moving anything, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const demo = await openDemo(page)
    await reload(demo)
    await expect(demo.getByRole('link')).toHaveCount(0)
    const loading = await places(page)
    expect(loading.rows).toHaveLength(3)

    // By themselves, as a page's would.
    await expect(demo.getByRole('link', { name: 'Creek Trail bridge' })).toBeVisible()
    expect(await places(page)).toEqual(loading)
  })
}

test('rows says it is loading, if that takes more than a second, and offers nothing to press', async ({ page }) => {
  const demo = await openDemo(page)
  await reload(demo)
  const status = demo.getByRole('status')
  await expect(status).toHaveText('')
  await expect(demo.locator('[aria-busy="true"]')).toHaveCount(1)
  // The skeletons are not there to be read.
  await expect(demo.getByRole('listitem')).toHaveCount(0)
  await expect(demo.getByRole('heading')).toHaveCount(0)

  await expect(status).toHaveText('Loading the work days…')
  await expect(status).toHaveCount(0)
  await expect(demo.getByRole('listitem')).toHaveCount(3)
})

test('rows moves between two solid colors, and stays still under reduced motion', async ({ page }) => {
  const demo = await openDemo(page)
  await reload(demo)
  const mark = demo.locator('li [aria-hidden="true"]').first()
  const { running, colors } = await mark.evaluate(async (element) => {
    const running = element
      .getAnimations({ subtree: true })
      .filter(({ effect }) => effect!.getComputedTiming().iterations === Infinity).length
    const colors: string[] = []
    for (let frame = 0; frame < 30; frame += 1) {
      colors.push(getComputedStyle(element, '::after').backgroundColor)
      await new Promise(requestAnimationFrame)
    }
    return { running, colors }
  })
  expect(running).toBe(1)
  expect(new Set(colors).size).toBeGreaterThan(5)
  for (const color of colors) expect(color).not.toMatch(/\/|rgba/)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await reload(demo)
  expect(await mark.evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0)
})

test('rows makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  // While it loads, which is what it is a picture of.
  await expectOpenGraph(page, { prepare: ({ demo }) => reload(demo) })
})
