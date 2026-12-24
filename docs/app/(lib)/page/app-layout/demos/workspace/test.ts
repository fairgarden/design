import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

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

test('workspace renders a page of an app, with what to do with a document in a ⋮', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const main = preview.getByRole('main')
  await expect(main).toHaveAttribute('id', 'workspace-main')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Seed library')

  // One skip link, first in the page, to the page.
  const skip = preview.getByRole('link', { name: 'Skip to main content' })
  await expect(skip).toHaveCount(1)
  await expect(skip).toHaveAttribute('href', '#workspace-main')

  // The sidebar says which page.
  const pages = preview.getByRole('navigation', { name: 'Garden' })
  await expect(pages.locator('[aria-current="page"]')).toHaveText('Seed library')

  await main.getByRole('button', { name: 'More actions' }).click()
  await expect(page.getByRole('menuitem', { name: 'Print Borrowing' })).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

// On its preview route, a page of its own: the frame answers to the window, so both margins show.
for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 844 }, colorScheme, reducedMotion: 'reduce' })

      test('workspace matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(`/preview${route}`)
        await page.waitForLoadState('networkidle')
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`workspace-${width}-${colorScheme}.png`)
      })
    })
  }
}

test('workspace makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
