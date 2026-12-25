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

test('members edits a cell in place, cancels, refuses a wrong value and filters', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  // Enter saves.
  // Editing lays the field over the cell: no column changes width.
  const headers = preview.getByRole('columnheader')
  const widths = async () => Promise.all((await headers.all()).map(async (header) => Math.round((await header.boundingBox())!.width)))
  const before = await widths()
  await preview.getByRole('button', { name: 'Edit dues, Sam Lee $25.00' }).click()
  const dues = preview.getByRole('textbox', { name: 'Edit dues, Sam Lee' })
  await expect(dues).toBeFocused()
  expect(await widths()).toEqual(before)
  await dues.fill('30')
  await dues.press('Enter')
  await expect(preview.getByRole('button', { name: 'Edit dues, Sam Lee $30.00' })).toBeFocused()

  // Escape cancels.
  await preview.getByRole('button', { name: 'Edit dues, Sam Lee $30.00' }).click()
  await dues.fill('99')
  await dues.press('Escape')
  await expect(preview.getByRole('button', { name: 'Edit dues, Sam Lee $30.00' })).toBeVisible()

  // A value the column can't take stays open, marked invalid.
  await preview.getByRole('button', { name: 'Edit dues, Sam Lee $30.00' }).click()
  await dues.fill('thirty')
  await dues.press('Enter')
  await expect(dues).toHaveAttribute('aria-invalid', 'true')
  await dues.press('Escape')

  // A checkbox saves as it changes.
  const volunteer = preview.getByRole('checkbox', { name: 'Edit volunteer, Sam Lee' })
  await volunteer.click()
  await expect(volunteer).toHaveAttribute('aria-checked', 'true')

  // A wheel over the table scrolls the page: the table's scroll area only holds the sideways scroll.
  await page.setViewportSize({ width: 1280, height: 500 })
  const scrolled = await page.evaluate(() => window.scrollY)
  await preview.locator('table').hover()
  await page.mouse.wheel(0, 300)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrolled)

  // The filter matches any column's words.
  const filter = preview.getByRole('searchbox', { name: 'Find a member' })
  await filter.fill('kofi')
  await expect(preview.locator('tbody tr')).toHaveCount(1)
  await filter.fill('zzz')
  await expect(preview.getByRole('status')).toHaveText('No members match “zzz”.')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('below 768 px of the table', () => {
  test.use({ viewport: { width: 390, height: 900 } })

  test('members stacks its rows and edits one in a sheet', async ({ page }) => {
    const preview = await openPreview(page)
    await expect(preview.getByRole('button', { name: /^Edit dues/ })).toHaveCount(0)
    await preview.getByRole('button', { name: 'Edit Sam Lee' }).click()

    const sheet = page.getByRole('dialog', { name: 'Edit Sam Lee' })
    await expect(sheet).toBeVisible()
    await sheet.getByRole('textbox', { name: 'Dues' }).fill('40')
    // A select in the sheet opens over it, and takes a choice.
    const plot = sheet.getByRole('combobox', { name: 'Plot' })
    await plot.click()
    const option = page.getByRole('option').last()
    const choice = (await option.textContent())!.trim()
    await option.click()
    await expect(plot).toContainText(choice)
    // What was typed isn't thrown away by Escape, or by a press on whatever shows beside the sheet.
    await page.keyboard.press('Escape')
    await page.mouse.click(2, 2)
    await expect(sheet.getByRole('textbox', { name: 'Dues' })).toHaveValue('40')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await expect(sheet).toBeHidden()
    await expect(preview.getByText('$40.00').filter({ visible: true })).toBeVisible()

    // With nothing changed, Escape closes it.
    await preview.getByRole('button', { name: 'Edit Sam Lee' }).click()
    await expect(sheet).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
  })
})

test('members saves a cell that is left, and leaves focus where it went', async ({ page }) => {
  const preview = await openPreview(page)
  const edit = (name: string) => preview.getByRole('button', { name })

  // Tab goes on to the row's next field, not back to the cell it left.
  await edit('Edit name, Sam Lee').click()
  await preview.getByRole('textbox', { name: 'Edit name, Sam Lee' }).fill('Samuel Lee')
  await page.keyboard.press('Tab')
  await expect(edit('Edit name, Samuel Lee')).toBeVisible()
  await expect(preview.getByRole('combobox', { name: 'Edit plot, Samuel Lee' })).toBeFocused()

  // A press on another field is that field's.
  await edit('Edit dues, Samuel Lee').click()
  await preview.getByRole('textbox', { name: 'Edit dues, Samuel Lee' }).fill('35')
  const filter = preview.getByRole('searchbox')
  await filter.click()
  await expect(edit('Edit dues, Samuel Lee $35.00')).toBeVisible()
  await expect(filter).toBeFocused()
})

test('members makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
