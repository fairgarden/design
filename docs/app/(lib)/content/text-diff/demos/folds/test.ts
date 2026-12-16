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

test('folds keeps a section of context around the change and folds the rest', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  // Sections 1–4 and 8–9 fold; 5 and 7 stay beside the amended 6.
  const first = preview.getByRole('button', { name: 'Show 4 unchanged sections' })
  await expect(first).toHaveAttribute('aria-expanded', 'false')
  await expect(preview.getByRole('button', { name: 'Show 2 unchanged sections' })).toBeVisible()
  await expect(preview.getByText('Section 5. Plots.')).toBeVisible()
  await expect(preview.getByText('Section 7. Tools.')).toBeVisible()
  await expect(preview.getByText('Section 1. Name.')).toBeHidden()
  await expect(preview.locator('ins')).toHaveText(['Inserted: or by drip line,', 'Inserted: or the evening'])

  // Opening a fold shows its sections and renames it.
  await first.click()
  await expect(preview.getByText('Section 1. Name.')).toBeVisible()
  await expect(preview.getByRole('button', { name: 'Hide 4 unchanged sections' })).toHaveAttribute('aria-expanded', 'true')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
