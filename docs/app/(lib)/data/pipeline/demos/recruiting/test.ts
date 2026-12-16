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

test('recruiting sets the stages side by side', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  for (const stage of ['Interested', 'Visited', 'Applied', 'Joined']) {
    await expect(preview.getByRole('heading', { name: stage })).toBeVisible()
  }
  await expect(preview.getByRole('group', { name: 'Stage' })).toBeHidden()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('below 768 px of the pipeline', () => {
  test.use({ viewport: { width: 390, height: 900 } })

  test('recruiting shows one stage at a time', async ({ page }) => {
    const preview = await openPreview(page)
    await expect(preview.getByRole('heading', { name: 'Interested' })).toBeVisible()
    await expect(preview.getByRole('heading', { name: 'Visited' })).toBeHidden()
    await preview.getByRole('button', { name: 'Visited' }).click()
    await expect(preview.getByText('Ruth Okafor')).toBeVisible()
    await expect(preview.getByRole('heading', { name: 'Interested' })).toBeHidden()
  })
})

test('recruiting makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
