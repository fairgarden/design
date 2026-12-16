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

test('a gift picks a preset or types its own amount, in the locale’s marks', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  await expect(preview.getByRole('button', { name: '$50' })).toHaveAttribute('aria-pressed', 'true')
  await preview.getByRole('button', { name: 'Other amount' }).click()
  const other = preview.getByRole('textbox', { name: 'Other amount' })
  await other.fill('1234.5')
  await other.blur()
  await expect(other).toHaveValue('1,234.50')
  // A German page writes the group and decimal marks the other way round.
  await expect(preview.getByRole('textbox', { name: 'Jahresbeitrag' })).toHaveValue('1.234,50')
  await expect(preview.getByText('€')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('gift makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
