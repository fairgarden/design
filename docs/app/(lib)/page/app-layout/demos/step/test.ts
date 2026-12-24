import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `docs/app`
// (the component's own name starts with `app` too). Route groups such as
// `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

/** The demo's preview surface, without its code, once that has loaded. */
async function openPreview(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The tabs and the source buttons are disabled until the code's content lands.
  await expect(demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]')).toHaveCount(0, { timeout: 30000 })
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

test('step renders one thing to do, with nowhere else to go', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  await expect(preview.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Sign in')
  await expect(preview.getByRole('textbox', { name: 'Email Address' })).toBeVisible()
  // The layout is as wide as what it is put in, here a flex row, so the step is in its middle.
  const [layout, room] = await preview.getByRole('main').evaluate((main) => {
    const root = main.parentElement!.parentElement!
    const { paddingLeft, paddingRight } = getComputedStyle(root.parentElement!)
    return [root.getBoundingClientRect().width, root.parentElement!.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight)]
  })
  expect(layout).toBeCloseTo(room, 0)

  // On a phone too, where a menu would show if there were one.
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(preview.getByRole('navigation')).toHaveCount(0)
    await expect(preview.getByRole('button')).toHaveText(['Send the Code'])
  }

  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

// On its preview route, a page of its own: the frame answers to the window, so both margins show.
for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 844 }, colorScheme, reducedMotion: 'reduce' })

      test('step matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(`/preview${route}`)
        await page.waitForLoadState('networkidle')
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`step-${width}-${colorScheme}.png`)
      })
    })
  }
}
