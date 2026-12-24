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

test('a mailing address orders its fields by country', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const order = () => preview.locator('input[autocomplete]').evaluateAll((inputs) => inputs.map((input) => input.getAttribute('autocomplete')))

  await expect(preview.getByRole('textbox', { name: 'ZIP Code' })).toHaveValue('12534')
  expect(await order()).toEqual(['address-line1', 'address-line2', 'address-level2', 'address-level1', 'postal-code'])

  await preview.getByRole('combobox', { name: 'Country' }).click()
  await page.getByRole('option', { name: 'Germany' }).click()
  await expect(preview.getByRole('textbox', { name: 'Postal Code' })).toBeVisible()
  expect(await order()).toEqual(['address-line1', 'address-line2', 'postal-code', 'address-level2'])

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('a part left empty says what to enter, under its own field', async ({ page }) => {
  const preview = await openPreview(page)
  const city = preview.getByRole('textbox', { name: 'City' })
  await expect(city).toHaveAttribute('required')
  await city.fill('')
  await expect(preview.getByText('Enter a city.')).toHaveCount(0)
  await city.press('Enter')
  await expect(city).toHaveAttribute('aria-invalid', 'true')
  await expect(city).toHaveAccessibleDescription('Enter a city.')
  await expect(preview.getByRole('textbox', { name: 'ZIP Code' })).not.toHaveAttribute('aria-invalid', 'true')
  await city.pressSequentially('H')
  await expect(preview.getByText('Enter a city.')).toHaveCount(0)
})

test('mailing makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
