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

test('it says what is wrong in words, and gives three places to go', async ({ page }) => {
  const errors = await open(page)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Page not found')
  await expect(main.getByRole('link')).toHaveText(['Home', 'See all programs', 'Write to us'])
  // The footer stands at the window's foot, however little there is to read.
  const foot = await page.getByRole('contentinfo').boundingBox()
  expect(foot!.y + foot!.height).toBeGreaterThanOrEqual(899)
  expect(errors).toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' })

      test('not-found matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await open(page)
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`not-found-${width}-${colorScheme}.png`, { fullPage: true })
      })
    })
  }
}
