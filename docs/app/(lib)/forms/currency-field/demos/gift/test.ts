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

  // The legend is the group's name too, written once.
  await expect(preview.getByText('Gift amount')).toHaveCount(1)
  await expect(preview.getByRole('group', { name: 'Gift amount' }).getByRole('button', { name: '$50' }).first()).toHaveAttribute('aria-pressed', 'true')
  await preview.getByRole('button', { name: 'Other amount' }).click()
  const other = preview.getByRole('textbox', { name: 'Other amount' })
  await other.fill('1234.5')
  await other.blur()
  await expect(other).toHaveValue('1,234.50')
  // A German page writes the group and decimal marks the other way round.
  await expect(preview.getByRole('textbox', { name: 'Jahresbeitrag' })).toHaveValue('1.234,50')
  await expect(preview.getByText('€', { exact: true })).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('an amount is checked as somebody leaves it, and then as it changes', async ({ page }) => {
  const preview = await openPreview(page)
  const dues = preview.getByRole('textbox', { name: 'Jahresbeitrag' })
  const error = preview.getByText('Geben Sie 5 € oder mehr ein.')
  const valid = () => dues.evaluate((input: HTMLInputElement) => input.validity.valid)

  // “1” is on the way to “15”: no error yet, though a form wouldn't be sent with it.
  await dues.fill('')
  await dues.pressSequentially('1')
  await expect(error).toHaveCount(0)
  await expect(dues).not.toHaveAttribute('aria-invalid', 'true')
  expect(await valid()).toBe(false)
  await dues.pressSequentially('5')
  expect(await valid()).toBe(true)

  await dues.fill('1')
  await dues.blur()
  await expect(error).toBeVisible()
  await expect(dues).toHaveAttribute('aria-invalid', 'true')
  await expect(dues).toHaveAccessibleDescription(/Mindestens 5 €.*Geben Sie 5 € oder mehr ein\./)
  // As typed, to be put right.
  await expect(dues).toHaveValue('1')

  await dues.focus()
  await page.keyboard.press('End')
  await page.keyboard.type('5')
  await expect(error).toHaveCount(0)
  await expect(dues).not.toHaveAttribute('aria-invalid', 'true')
})

test('the amount picked prints in place of the buttons', async ({ page }) => {
  const preview = await openPreview(page)
  const printed = preview.getByRole('paragraph').filter({ hasText: /^\$50$/, visible: true })
  await expect(printed).toHaveCount(0)
  await page.emulateMedia({ media: 'print' })
  await expect(printed).toHaveCount(1)
  await expect(preview.getByRole('button', { name: '$50' })).toHaveCount(0)
})

test('gift makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
