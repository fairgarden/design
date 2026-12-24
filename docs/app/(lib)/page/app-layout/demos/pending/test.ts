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

test('pending shows the next page’s title at once, and the page when it is there', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const main = preview.getByRole('main')
  const pages = preview.getByRole('navigation', { name: 'Garden' })

  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Your details')
  await pages.getByRole('link', { name: 'Garden rules' }).click()
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Garden rules')
  await expect(main.locator('[aria-busy=true]').first()).toBeAttached()
  await expect(pages.locator('[aria-current="page"]')).toHaveText('Garden rules')
  await expect(main.locator('[aria-busy=true]')).toHaveCount(0)
  await expect(main.getByRole('heading', { level: 2, name: 'Water' })).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

// On its preview route, a page of its own: the frame answers to the window, so both margins show.
for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 844 }, colorScheme, reducedMotion: 'reduce' })

      test('pending matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.clock.install({ time: new Date('2026-12-23T12:00:00') })
        await page.goto(`/preview${route}`)
        await page.waitForLoadState('networkidle')
        await page.evaluate(() => document.fonts.ready)
        // While the rules are on their way: the page's clock stands still, so they stay there for as long as the picture takes.
        await page.clock.pauseAt(new Date('2026-12-23T12:00:10'))
        if (width < 1024) await page.getByRole('button', { name: 'Menu' }).click()
        await page.getByRole('navigation', { name: 'Garden' }).getByRole('link', { name: 'Garden rules' }).click()
        // Long enough for the drawer to close, and not for the page to come.
        await page.clock.runFor(200)
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await expect(page.locator('main [aria-busy=true]').first()).toBeAttached()
        await expect(page).toHaveScreenshot(`pending-${width}-${colorScheme}.png`)
      })
    })
  }
}
