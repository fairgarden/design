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

test('attachments adds chosen files to the list and removes them', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  await expect(preview.getByRole('link', { name: 'seed-order.pdf' })).toBeVisible()
  await expect(preview.getByText('184 kB')).toBeVisible()
  await expect(preview.getByRole('progressbar')).toBeVisible()
  await expect(preview.getByText(/can’t be attached/)).toBeVisible()

  await preview.locator('input[type="file"]').setInputFiles({ name: 'compost.png', mimeType: 'image/png', buffer: Buffer.alloc(1200) })
  await expect(preview.getByText('compost.png', { exact: true })).toBeVisible()
  // It can be removed once it is uploaded.
  await expect(preview.getByRole('button', { name: 'Remove compost.png' })).toHaveCount(0)
  await preview.getByRole('button', { name: 'Remove compost.png' }).press('Enter')
  await expect(preview.getByText('compost.png', { exact: true })).toHaveCount(0)
  // Focus stays in the list.
  await expect(preview.getByRole('list').getByRole('button', { name: /^Remove/ }).last()).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test("the browser's own file input takes the button's place, for a keyboard too", async ({ page }) => {
    await page.goto(route)
    const preview = page.locator('[class*="_preview"]').first()
    const input = preview.locator('input[type="file"]')
    await expect(input).toBeVisible()
    await expect(input).toHaveAccessibleName('Attach receipts')
    await expect(preview.getByRole('button', { name: 'Choose Files' })).toHaveCount(0)
    await input.focus()
    await expect(input).toBeFocused()
    await expect(input).not.toHaveAttribute('tabindex', '-1')
  })
})

test('attachments makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
