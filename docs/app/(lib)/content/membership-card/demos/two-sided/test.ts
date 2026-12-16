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

test('two sides sit side by side, and print joined at a fold', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const pair = preview.getByRole('group', { name: 'Membership card, front and back' })
  const front = pair.locator('section').filter({ hasText: 'Riverside Community Garden' })
  const back = pair.locator('section').filter({ has: page.getByRole('img', { name: 'Check-in code' }) })

  await expect(front.getByText('Maya Ortiz')).toBeVisible()
  // The address shows without its protocol, and links to the whole of it.
  const link = back.getByRole('link', { name: 'example.org/c/RCG-0412' })
  await expect(link).toHaveAttribute('href', 'https://example.org/c/RCG-0412')
  await expect(back.getByText('Can’t scan? Go to')).toBeVisible()

  // On screen at their full width, side by side where the preview fits both.
  const frontBox = (await front.boundingBox())!
  const backBox = (await back.boundingBox())!
  expect(Math.round(frontBox.width)).toBe(320)
  if (((await preview.boundingBox())!.width) >= 660) expect(backBox.y).toBe(frontBox.y)

  // In print: each face 85.6 mm (323.5 px), the back flush against the front's dashed end edge.
  await page.emulateMedia({ media: 'print' })
  const printedFront = (await front.boundingBox())!
  const printedBack = (await back.boundingBox())!
  expect(Math.abs(printedFront.width - 323.5)).toBeLessThan(2)
  expect(Math.abs(printedBack.width - 323.5)).toBeLessThan(2)
  expect(Math.abs(printedBack.x - (printedFront.x + printedFront.width))).toBeLessThan(1)
  expect(printedBack.y).toBe(printedFront.y)
  await expect(front).toHaveCSS('border-right-style', 'dashed')
  await expect(back).toHaveCSS('border-left-style', 'none')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
