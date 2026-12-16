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

test('member names the record, its status and facts, its actions and sections', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const header = preview.locator('header')

  await expect(header.getByRole('heading', { level: 1, name: 'Maya Ortiz' })).toBeVisible()
  await expect(header.getByText('Active')).toBeVisible()
  await expect(header.locator('dt', { hasText: 'Member since' })).toBeVisible()
  await expect(header.locator('dd', { hasText: 'March 2019' })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Edit Member' })).toBeVisible()
  await expect(header.getByRole('tab', { name: 'Activity' })).toBeVisible()

  // From 768 px of the header the actions share the title's row.
  const [title, edit] = await Promise.all([header.getByRole('heading', { level: 1 }).boundingBox(), header.getByRole('button', { name: 'Edit Member' }).boundingBox()])
  expect(edit!.x).toBeGreaterThan(title!.x + title!.width)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('member makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
