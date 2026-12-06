import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('actions moves through its items with the arrow keys', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })

  const trigger = demo.getByRole('button', { name: 'Note Actions' })
  await trigger.focus()
  await page.keyboard.press('Enter')

  const menu = page.getByRole('menu', { name: 'Note Actions' })
  await expect(menu).toBeVisible()
  const item = (name: string) => menu.getByRole('menuitem', { name })
  await expect(item('Download note')).toBeFocused()

  await page.keyboard.press('ArrowDown')
  await expect(item('Find similar notes')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(item('Move to')).toBeFocused()
  // Over the separator, into the Danger zone group.
  await page.keyboard.press('ArrowDown')
  await expect(item('Delete note')).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(item('Move to')).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(demo.locator('[class*="__preview"]').first().getByText('No action yet.')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('actions runs an item, opens the submenu and dismisses outside by pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })

  const trigger = demo.getByRole('button', { name: 'Note Actions' })
  await expect(trigger).toHaveAttribute('aria-haspopup', 'menu')
  await trigger.click()
  const menu = page.getByRole('menu', { name: 'Note Actions' })
  await expect(menu).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.getByText('Danger zone')).toBeVisible()
  await expect(menu.getByRole('separator')).toHaveCount(1)

  // A plain item runs its action and closes the menu.
  await menu.getByRole('menuitem', { name: 'Download note' }).click()
  await expect(menu).toBeHidden()
  await expect(demo.locator('[class*="__preview"]').first().getByText('Downloaded the note.')).toBeVisible()

  // The submenu opens from the keyboard on its first item; its disabled item says why.
  await trigger.click()
  const moveTo = menu.getByRole('menuitem', { name: 'Move to' })
  await expect(moveTo).toHaveAttribute('aria-haspopup', 'menu')
  await moveTo.focus()
  await page.keyboard.press('ArrowRight')
  const submenu = page.getByRole('menu').filter({
    has: page.getByRole('menuitem', { name: 'Spring count' }),
  })
  await expect(submenu).toBeVisible()
  await expect(submenu.getByRole('menuitem', { name: 'Spring count' })).toBeFocused()
  await expect(
    submenu.getByRole('menuitem', { name: 'Archive (needs 1 photo)' }),
  ).toHaveAttribute('aria-disabled', 'true')
  // ArrowLeft closes the submenu and returns to its trigger.
  await page.keyboard.press('ArrowLeft')
  await expect(submenu).toBeHidden()
  await expect(moveTo).toBeFocused()

  // By pointer: a submenu item runs and closes every menu.
  await moveTo.click()
  await expect(submenu).toBeVisible()
  await submenu.getByRole('menuitem', { name: 'Meadow survey' }).click()
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(demo.locator('[class*="__preview"]').first().getByText('Moved to Meadow survey.')).toBeVisible()

  // An outside press closes without running anything.
  await trigger.click()
  await expect(menu).toBeVisible()
  await page.mouse.click(1, 1)
  await expect(menu).toBeHidden()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await expect(demo.locator('[class*="__preview"]').first().getByText('Moved to Meadow survey.')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
