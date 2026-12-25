import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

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

test('refused, it says so without saying which was wrong, and keeps what was typed', async ({ page }) => {
  const errors = await open(page)
  const main = page.getByRole('main')
  const [email, password] = [main.getByRole('textbox', { name: 'Email Address' }), main.getByRole('textbox', { name: 'Password' })]
  await main.getByRole('button', { name: 'Sign In' }).click()
  await expect(main.getByText('Enter your password.')).toBeVisible()
  await expect(email).toBeFocused()
  await email.fill('maya@example.org')
  await password.fill('seedling')
  await page.keyboard.press('Enter')
  await expect(main.getByRole('button', { name: 'Signing In…' })).toBeVisible()
  const summary = main.getByText('That email address and password don’t go together')
  await expect(summary).toBeVisible()
  await expect(email).toHaveValue('maya@example.org')
  await expect(password).toHaveValue('seedling')
  await main.getByRole('link', { name: 'Check your password.' }).click()
  await expect(password).toBeFocused()
  expect(errors).toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' })

      test('sign-in matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await open(page)
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`sign-in-${width}-${colorScheme}.png`, { fullPage: true })
      })
    })
  }
}

test('sign-in makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
