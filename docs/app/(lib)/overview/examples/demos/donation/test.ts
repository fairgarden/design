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

test('nothing is picked beforehand, and the button says what will be given', async ({ page }) => {
  const errors = await open(page)
  const main = page.getByRole('main')
  await expect(main.locator('button[aria-pressed="true"]')).toHaveCount(0)
  const give = main.getByRole('button', { name: /^Give($| \$)/ })
  await expect(give).toHaveText('Give')
  await main.getByRole('button', { name: '$50', exact: true }).click()
  await expect(give).toHaveText('Give $50')
  await main.getByRole('switch', { name: /Give Monthly/ }).click()
  await expect(give).toHaveText('Give $50 a Month')
  await main.getByRole('button', { name: 'Other Amount' }).click()
  await main.getByRole('textbox', { name: 'Other Amount' }).fill('12.50')
  await main.getByRole('textbox', { name: 'Your Name' }).fill('Maya Ortiz')
  await expect(give).toHaveText('Give $12.50 a Month')
  await main.getByRole('textbox', { name: 'Email Address' }).fill('maya@example.org')
  await give.click()
  await expect(main.getByRole('button', { name: 'Opening Payment…' })).toBeVisible()
  expect(errors).toEqual([])
})

test('sent empty, it says what is missing, and links to each', async ({ page }) => {
  await open(page)
  const main = page.getByRole('main')
  const give = main.getByRole('button', { name: /^Give($| \$)/ })
  await give.click()
  await expect(main.getByText('3 answers to go')).toBeVisible()
  await main.getByRole('link', { name: 'Choose an amount, or enter another one.' }).click()
  const first = main.getByRole('button', { name: '$25', exact: true })
  await expect(first).toBeFocused()
  await expect(main.getByRole('group', { name: 'Gift Amount' }).last()).toHaveAccessibleDescription(/Choose an amount/)
  await page.keyboard.press('Enter')
  await expect(give).toHaveText('Give $25')
  await expect(main.getByText('2 answers to go')).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' })

      test('donation matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await open(page)
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`donation-${width}-${colorScheme}.png`, { fullPage: true })
      })
    })
  }
}
