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

test('a card names the member and prints at wallet size', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const card = preview.locator('section').filter({ hasText: 'Riverside Community Garden' })

  await expect(card.getByText('Maya Ortiz')).toBeVisible()
  await expect(card.locator('dd', { hasText: 'RCG-0412' })).toBeVisible()
  await expect(card.locator('dd', { hasText: 'Dec 31, 2027' })).toBeVisible()
  await expect(card.getByRole('img', { name: 'Check-in code' })).toBeVisible()

  // 85.6 mm is 323.5 CSS px in print.
  await page.emulateMedia({ media: 'print' })
  const width = (await card.boundingBox())!.width
  expect(Math.abs(width - 323.5)).toBeLessThan(2)
  // The band prints solid, its words knocked out in white so they read on it.
  const organization = card.getByText('Riverside Community Garden')
  await expect(organization).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(organization.locator('..')).toHaveCSS('background-color', 'rgb(0, 0, 0)')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('card makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
