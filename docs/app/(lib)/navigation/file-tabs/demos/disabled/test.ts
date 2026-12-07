import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('disabled keeps every tab and its trigger disabled, the selection unchanged', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting. (The code's
  // tabs: the preview's tabs are disabled for good.)
  const files = demo.getByRole('tablist', { name: 'Files' })
  await expect(files).toBeVisible({ timeout: 30000 })
  await expect(files.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]')).toHaveCount(0, {
    timeout: 30000,
  })
  // The code's source buttons, enabled once its content lands. `.last()`: the preview's own
  // "More actions" trigger comes first in the DOM (and in the disabled demo it never enables).
  await expect(demo.getByRole('button', { name: /^(Copy .* source|Copy code|More actions)$/ }).last()).toBeEnabled({
    timeout: 30000,
  })
  const preview = demo.locator('[class*="__preview"]').first()

  const tablist = preview.getByRole('tablist', { name: 'Spring packet' })
  const tabs = tablist.getByRole('tab')
  await expect(tabs).toHaveText(['Planting calendar', 'Seed order', 'Tool inventory'])
  for (const tab of await tabs.all()) {
    await expect(tab).toBeDisabled()
    // Muted and underlined, never dimmed.
    await expect(tab).toHaveCSS('opacity', '1')
  }
  // The selected tab stays selected while disabled, and keeps its weight.
  const seed = tablist.getByRole('tab', { name: 'Seed order' })
  await expect(seed).toHaveAttribute('aria-selected', 'true')
  const weight = (name: string) =>
    tablist
      .getByRole('tab', { name })
      .locator('[data-label]')
      .evaluate((label) => Number(getComputedStyle(label).fontWeight))
  expect(await weight('Seed order')).toBeGreaterThan(await weight('Planting calendar'))
  await expect(preview.getByRole('tabpanel')).toHaveAccessibleName('Seed order')

  const trigger = preview.getByRole('button', { name: 'More actions' })
  await expect(trigger).toBeDisabled()
  await expect(preview.getByText('Loading…')).toBeVisible()

  // A click chooses no other document, and the trigger opens no menu. `force`: Playwright waits
  // for an enabled target otherwise, and clicking the disabled element is the point.
  await tablist.getByRole('tab', { name: 'Tool inventory' }).click({ force: true })
  await expect(tablist.getByRole('tab', { name: 'Seed order' })).toHaveAttribute('aria-selected', 'true')
  await expect(tablist.getByRole('tab', { name: 'Tool inventory' })).toHaveAttribute('aria-selected', 'false')
  await trigger.click({ force: true })
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(trigger).not.toHaveAttribute('aria-expanded', 'true')

  // Nor does the keyboard: arrows and Enter from the selected tab change nothing.
  await seed.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(seed).toHaveAttribute('aria-selected', 'true')
  await expect(tablist.getByRole('tab', { selected: true })).toHaveCount(1)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
