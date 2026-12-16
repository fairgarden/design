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

test('an amendment shows its status, tally and text, and the ballot records a vote', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  // Two motions, each its own article under its number.
  await expect(preview.locator('article')).toHaveCount(2)
  const motion = preview.locator('article').filter({ hasText: 'Motion 2027-04' })
  const next = preview.locator('article').filter({ hasText: 'Motion 2027-05' })
  await expect(next.getByText('Open', { exact: true })).toBeVisible()
  await expect(motion.getByRole('heading', { name: 'That Article IV, Section 1 be amended as follows.' })).toBeVisible()
  await expect(motion.getByText('Adopted')).toBeVisible()
  await expect(motion.getByText('42')).toBeVisible()
  await expect(motion.locator('del')).toHaveCount(1)

  // The ballot is inside the motion it votes on.
  await next.getByRole('radio', { name: 'Yes' }).click()
  await next.getByRole('button', { name: 'Cast Vote' }).click()
  await expect(next.getByRole('status').filter({ hasText: 'You voted: Yes' })).toBeVisible()
  // The Cast Vote button goes with the vote: the focus moves to the status that says it.
  await expect(next.getByRole('status')).toBeFocused()
  await expect(preview.getByRole('button', { name: 'Cast Vote' })).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('amendment makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
