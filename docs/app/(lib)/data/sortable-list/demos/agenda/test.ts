import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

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

test('an agenda reorders by its buttons, keeping focus and saying the move', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const rows = preview.getByRole('list', { name: 'Agenda' }).getByRole('listitem')

  await expect(rows.first()).toContainText('Approve last minutes')
  await preview.getByRole('button', { name: 'Move Approve last minutes down' }).click()
  await expect(rows.nth(1)).toContainText('Approve last minutes')
  await expect(preview.getByRole('button', { name: 'Move Approve last minutes down' })).toBeFocused()
  await expect(preview.getByRole('status')).toHaveText('Approve last minutes, 2 of 4')
  await expect(preview.getByRole('button', { name: 'Move Treasurer’s report up' })).toBeDisabled()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('agenda makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
