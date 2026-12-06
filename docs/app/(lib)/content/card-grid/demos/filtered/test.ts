import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

async function openDemo(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs and code actions are disabled until then, so wait for both before
  // interacting: a one-file demo has no tabs.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  await expect(
    demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first(),
  ).toBeEnabled({ timeout: 30000 })
  // The rendered demo, apart from the code panel. `__preview` is a CSS Module class whose local
  // name is stable across builds; only its hash suffix changes.
  return demo.locator('[class*="__preview"]').first()
}

// Card title links point at the demo's own anchor; clear it so the next activation is observable.
async function clearHash(page: Page) {
  await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search))
  await expect(page).not.toHaveURL(/#/)
}

test('filtered narrows the list and updates the count by pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  const virtualOnly = preview.getByRole('button', { name: 'Virtual Only' })
  const hideVirtual = preview.getByRole('button', { name: 'Hide Virtual' })
  const count = preview.getByRole('status').filter({ hasText: /\d+ events?/ })
  const list = preview.getByRole('list')
  const items = list.getByRole('listitem')

  await expect(virtualOnly).toHaveAttribute('aria-pressed', 'false')
  await expect(hideVirtual).toHaveAttribute('aria-pressed', 'false')
  await expect(count).toHaveText('4 events')
  await expect(count).toHaveAttribute('aria-live', 'polite')
  // One list of cards, in source order; each item's text is its title then its format.
  await expect(list).toHaveCount(1)
  await expect(items).toHaveText([
    /^Night walk\s*In person$/,
    /^Seed swap\s*In person$/,
    /^Stream ecology talk\s*Virtual$/,
    /^Trail crew day\s*In person$/,
  ])

  await virtualOnly.click()
  await expect(virtualOnly).toHaveAttribute('aria-pressed', 'true')
  await expect(count).toHaveText('1 event')
  await expect(items).toHaveText([/^Stream ecology talk\s*Virtual$/])

  await virtualOnly.click()
  await expect(virtualOnly).toHaveAttribute('aria-pressed', 'false')
  await expect(count).toHaveText('4 events')
  await hideVirtual.click()
  await expect(hideVirtual).toHaveAttribute('aria-pressed', 'true')
  await expect(count).toHaveText('3 events')
  await expect(items).toHaveText([/^Night walk/, /^Seed swap/, /^Trail crew day/])
  await expect(preview.getByRole('link', { name: 'Stream ecology talk' })).toHaveCount(0)

  // The same element announces every change: the count stays mounted across filters.
  const countHandle = await count.elementHandle()
  await hideVirtual.click()
  await expect(count).toHaveText('4 events')
  expect(await countHandle!.evaluate((node) => node.isConnected)).toBe(true)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('filtered shows the empty state and clears it from the keyboard', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  const virtualOnly = preview.getByRole('button', { name: 'Virtual Only' })
  const hideVirtual = preview.getByRole('button', { name: 'Hide Virtual' })
  const count = preview.getByRole('status').filter({ hasText: /\d+ events?/ })

  await virtualOnly.focus()
  await page.keyboard.press('Space')
  await expect(virtualOnly).toHaveAttribute('aria-pressed', 'true')
  await expect(count).toHaveText('1 event')
  await page.keyboard.press('Tab')
  await expect(hideVirtual).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(hideVirtual).toHaveAttribute('aria-pressed', 'true')

  // Both filters leave nothing: the list gives way to a filtered EmptyState (a status region),
  // and the count stays mounted with its new text.
  await expect(count).toHaveText('0 events')
  await expect(preview.getByRole('list')).toHaveCount(0)
  await expect(preview.getByRole('listitem')).toHaveCount(0)
  const empty = preview.getByRole('status').filter({ hasText: 'No events match these filters' })
  await expect(empty).toBeVisible()
  await expect(
    empty.getByRole('heading', { level: 3, name: 'No events match these filters' }),
  ).toBeVisible()
  await expect(empty).toContainText('leave nothing to show')

  const clear = empty.getByRole('button', { name: 'Clear Filters' })
  await clear.focus()
  await page.keyboard.press('Enter')

  await expect(empty).toHaveCount(0)
  await expect(count).toHaveText('4 events')
  await expect(preview.getByRole('list').getByRole('listitem')).toHaveCount(4)
  await expect(virtualOnly).toHaveAttribute('aria-pressed', 'false')
  await expect(hideVirtual).toHaveAttribute('aria-pressed', 'false')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('filtered clears the empty state by pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  const count = preview.getByRole('status').filter({ hasText: /\d+ events?/ })
  await preview.getByRole('button', { name: 'Virtual Only' }).click()
  await preview.getByRole('button', { name: 'Hide Virtual' }).click()
  await expect(count).toHaveText('0 events')

  await preview.getByRole('button', { name: 'Clear Filters' }).click()
  await expect(preview.getByRole('button', { name: 'Clear Filters' })).toHaveCount(0)
  await expect(count).toHaveText('4 events')
  await expect(preview.getByRole('list').getByRole('listitem')).toHaveCount(4)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('filtered card links activate by keyboard and pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  const seedSwap = preview.getByRole('link', { name: 'Seed swap' })
  await expect(seedSwap).toHaveAttribute('href', '#filtered')

  await clearHash(page)
  await seedSwap.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#filtered$/)

  await clearHash(page)
  await preview.getByRole('link', { name: 'Trail crew day' }).click()
  await expect(page).toHaveURL(/#filtered$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
