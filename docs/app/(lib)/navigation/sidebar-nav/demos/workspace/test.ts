import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

/** The demo's preview surface, once its code has loaded. */
async function openPreview(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The Demo's preview surface, without its code (a stable CSS Module local name).
  return demo.locator('[class*="_preview"]').first()
}

test('an app closes its sidebar to a rail of icons, each page still named', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const nav = preview.getByRole('navigation', { name: 'Workspace' })

  const close = nav.getByRole('button', { name: 'Close the sidebar' })
  await expect(close).toHaveAttribute('aria-expanded', 'true')
  await expect(nav.getByRole('link', { name: /^Applications/ })).toHaveAttribute('aria-current', 'page')
  // Counts are said in words; the status glyph names itself.
  await expect(nav.getByRole('link', { name: 'Applications 3 new' })).toBeVisible()
  await expect(nav.getByRole('img', { name: 'Needs review' })).toBeVisible()

  await close.click()
  const open = nav.getByRole('button', { name: 'Open the sidebar' })
  await expect(open).toHaveAttribute('aria-expanded', 'false')
  expect((await nav.boundingBox())!.width).toBeLessThanOrEqual(64)
  // The titles stay the links' names; a page without an icon shows its first letter.
  await expect(nav.getByRole('link', { name: /^Directory/ })).toBeVisible()
  await expect(nav.getByRole('link', { name: /^Archive/ })).toContainText('A')

  // Every rail row is one height, with a count, a status, neither, or an initial for an icon: a count that
  // arrives after the first render fills a slot already held, and never moves the rows below.
  const heights = await Promise.all(
    [/^Applications/, /^Mailing lists/, /^Directory/, /^Archive/].map(async (name) => (await nav.getByRole('link', { name }).boundingBox())!.height)
  )
  expect(new Set(heights).size, `rail rows: ${heights.join(', ')}`).toBe(1)

  await open.click()
  await expect(nav.getByRole('button', { name: 'Close the sidebar' })).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
