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

test('members filters the list and docks the selection bar while members are picked', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const filters = preview.getByRole('group', { name: 'Filters' })

  await expect(filters.getByRole('status')).toHaveText('2 members')
  await filters.getByRole('button', { name: 'Remove Bed A' }).click()
  await expect(filters.getByRole('status')).toHaveText('2 members')
  await filters.getByRole('button', { name: 'Clear Filters' }).click()
  await expect(filters.getByRole('status')).toHaveText('4 members')
  await expect(filters.getByRole('button', { name: 'Clear Filters' })).toHaveCount(0)

  await preview.getByRole('checkbox', { name: 'Maya Ortiz' }).click()
  await preview.getByRole('checkbox', { name: 'Sam Lee' }).click()
  await expect(preview.getByText('2 selected')).toBeVisible()
  await preview.getByRole('button', { name: 'Clear Selection' }).click()
  await expect(preview.getByRole('button', { name: 'Send Message' })).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('members keeps the keyboard in the bar as filters go', async ({ page }) => {
  const preview = await openPreview(page)
  const filters = preview.getByRole('group', { name: 'Filters' })

  // The next filter's × takes focus from one that is removed.
  await filters.getByRole('button', { name: 'Remove Volunteers' }).focus()
  await page.keyboard.press('Enter')
  await expect(filters.getByRole('button', { name: 'Remove Bed A' })).toBeFocused()

  // Clear Filters goes with the last of them: focus stays in the bar.
  await filters.getByRole('button', { name: 'Clear Filters' }).focus()
  await page.keyboard.press('Enter')
  await expect(filters.getByRole('button', { name: 'Clear Filters' })).toHaveCount(0)
  await expect(filters.getByRole('button', { name: 'Add Filter' })).toBeFocused()
})

test('the selection bar is part of what is docked at the foot, while it is held there', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 420 })
  const preview = await openPreview(page)
  await preview.getByRole('button', { name: 'Clear Filters' }).click()
  const first = preview.getByRole('checkbox', { name: 'Maya Ortiz' })
  await first.click()
  const bar = preview.locator('[class*="_selection"]').filter({ hasText: '1 selected' }).first()
  await expect(bar).toBeVisible()
  const foot = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--fgd-docked-foot'))

  // The list goes on under the window's foot, so the bar is held there: a toast stands clear of it.
  await first.evaluate((element) => window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - 330, behavior: 'instant' }))
  const height = await bar.evaluate((element) => (element as HTMLElement).offsetHeight)
  await expect.poll(foot).toBe(`${height}px`)

  // Past the list's end the bar is at rest in the page, and the foot is free.
  await bar.evaluate((element) => window.scrollBy({ top: element.getBoundingClientRect().bottom - 200, behavior: 'instant' }))
  await expect.poll(foot).toBe('')

  await first.evaluate((element) => window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - 330, behavior: 'instant' }))
  await expect.poll(foot).toBe(`${height}px`)
  await preview.getByRole('button', { name: 'Clear Selection' }).click()
  await expect.poll(foot).toBe('')
})

test('members makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
