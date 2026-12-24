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

test('document renders a page with its contents beside it', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const contents = preview.getByRole('navigation', { name: 'Contents' })
  await expect(contents).toBeVisible()
  await expect(contents.getByRole('link')).toHaveCount(9)
  // Each leads to a heading of the page.
  for (const href of await contents.getByRole('link').evaluateAll((links) => links.map((link) => link.getAttribute('href')!))) {
    await expect(preview.getByRole('main').locator(`:is(h2, h3)[id="${href.slice(1)}"]`)).toHaveCount(1)
  }

  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

// On its preview route, a page of its own: the frame answers to the window, so both margins show.
for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1500]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 844 }, colorScheme, reducedMotion: 'reduce' })

      test('document matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(`/preview${route}`)
        await page.waitForLoadState('networkidle')
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`document-${width}-${colorScheme}.png`)
      })
    })
  }
}
