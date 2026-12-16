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

test('a budget says what is left or how far over, and amounts carry their sign', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const budget = preview.getByRole('list', { name: 'Spring budget' })
  await expect(budget.getByText('$320.00 of $500.00')).toBeVisible()
  await expect(budget.getByText('$180.00 left')).toBeVisible()
  await expect(budget.getByText('$40.00 over')).toBeVisible()
  await expect(budget.getByRole('img', { name: 'Over budget' })).toBeVisible()

  const ledger = preview.getByRole('list', { name: 'March transactions' })
  await expect(ledger.getByText('-$120.00')).toBeVisible()
  await expect(ledger.getByText('+$40.00')).toBeVisible()
  await expect(ledger.locator('time').first()).toHaveText('Mar 2, 2027')

  // A title link takes its own row and no more: a click on another row doesn't follow it, one on its row does.
  await preview.getByText('Dues, Maya Ortiz').click()
  await expect(page).not.toHaveURL(/#seeds$/)
  // Its own row, at the date's corner: the link's stretched area covers the whole row.
  await ledger.getByRole('listitem').filter({ hasText: 'Seed order' }).click({ position: { x: 4, y: 4 } })
  await expect(page).toHaveURL(/#seeds$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('budget makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
