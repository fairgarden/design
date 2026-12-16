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

test('a month sets events on their days and offers one to the reader’s calendar', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  await expect(preview.getByRole('heading', { name: 'March 2027' })).toBeVisible()
  await expect(preview.locator('table').getByRole('link', { name: '9 am Spring workday' })).toBeVisible()
  // A day's events past three open from its "more", every one reachable.
  await expect(preview.locator('table').getByRole('link', { name: '6 pm Potluck' })).toHaveCount(0)
  await preview.locator('table').getByRole('button', { name: '1 more' }).click()
  const day = page.getByRole('dialog', { name: 'Saturday, March 13' })
  await expect(day.getByRole('link')).toHaveCount(4)
  await expect(day.getByRole('link', { name: '6 pm Potluck' })).toBeVisible()
  await page.keyboard.press('Escape')
  await preview.getByRole('button', { name: 'Next month' }).click()
  await expect(preview.getByRole('heading', { name: 'April 2027' })).toBeVisible()

  await preview.getByRole('button', { name: 'Add to Calendar' }).click()
  const file = page.getByRole('menuitem', { name: 'Download (.ics)' })
  await expect(file).toHaveAttribute('download', 'annual-meeting.ics')
  // A link in a menu reads as an item, without the link underline.
  await expect(file).toHaveCSS('text-decoration-line', 'none')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('below 768 px of the calendar', () => {
  test.use({ viewport: { width: 390, height: 900 } })

  test('a month lists its days with events', async ({ page }) => {
    const preview = await openPreview(page)
    await expect(preview.locator('table')).toBeHidden()
    await expect(preview.getByText('Saturday, March 13')).toBeVisible()
    await expect(preview.getByRole('link', { name: '1 pm Seed swap' }).filter({ visible: true })).toBeVisible()
  })
})

test('month makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
