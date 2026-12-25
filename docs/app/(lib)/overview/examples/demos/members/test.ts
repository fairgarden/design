import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The page by itself, outside the docs' layout.
const route = path
  .dirname(import.meta.filename)
  .split('/app/(lib)')
  .pop()!
const preview = `/preview${route}`

/** Opens the page, and gives what went wrong in it. */
async function open(page: Page) {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.goto(preview)
  await page.waitForLoadState('networkidle')
  return errors
}

test('a member is added in a dialog, and is on the list', async ({ page }) => {
  const errors = await open(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Members')
  await main.getByRole('button', { name: 'Add a Member' }).click()
  const dialog = page.getByRole('dialog', { name: 'Add a member' })
  await dialog.getByRole('button', { name: 'Add Member' }).click()
  await expect(dialog.getByText('Enter their name.')).toBeVisible()
  await expect(dialog.getByText('Choose a bed.')).toBeVisible()
  await dialog.getByRole('textbox', { name: 'Name' }).fill('Rosa Kim')
  // Beside the dialog: what was typed stays.
  await page.mouse.click(5, 5)
  await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue('Rosa Kim')
  await dialog.getByRole('combobox', { name: 'Bed' }).click()
  await page.getByRole('option', { name: 'Bed B' }).click()
  await dialog.getByRole('button', { name: 'Add Member' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('Rosa Kim added')).toBeVisible()
  await expect(main.getByRole('row', { name: /Rosa Kim/ })).toBeVisible()
  await expect(main.getByRole('button', { name: 'Add a Member' })).toBeFocused()
  expect(errors).toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' })

      test('members matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await open(page)
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`members-${width}-${colorScheme}.png`, { fullPage: true })
      })
    })
  }
}
