import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

/** Opens the demo and waits until it has finished loading; returns the preview. */
async function open(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The code's tabs are disabled until then, so wait for them before interacting.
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
  return demo.locator('[class*="__preview"]').first()
}

test('frames renders a joined and an unframed header, each on its own', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  // The joined header's box opens with the season's summary.
  await expect(demo.getByText('2026 harvest: 68 kg from fourteen plots, 52 kg to the food bank.')).toBeVisible()

  // Two headers of the same sheets, in DOM order: nth(0) is the joined one, nth(1) the unframed one.
  const lists = demo.getByRole('tablist', { name: 'Harvest records' })
  await expect(lists).toHaveCount(2)
  await expect(demo.getByRole('button', { name: 'More actions' })).toHaveCount(2)
  for (const index of [0, 1]) {
    await expect(lists.nth(index).getByRole('tab')).toHaveText(['Tally sheet', 'Food bank receipt', 'Notes'])
    await expect(lists.nth(index).getByRole('tab', { name: 'Tally sheet' })).toHaveAttribute('aria-selected', 'true')
  }

  // Keyboard in the joined one: arrows move focus without choosing (manual activation), Enter chooses.
  const joined = lists.nth(0)
  await joined.getByRole('tab', { name: 'Tally sheet' }).focus()
  await page.keyboard.press('ArrowRight')
  const receipt = joined.getByRole('tab', { name: 'Food bank receipt' })
  await expect(receipt).toBeFocused()
  await expect(receipt).toHaveAttribute('aria-selected', 'false')
  await page.keyboard.press('Enter')
  await expect(receipt).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByText('Received 52 kg of fresh produce for the Thursday pantry.')).toBeVisible()
  await expect(demo.getByRole('tabpanel', { name: 'Food bank receipt' })).toBeVisible()

  // The unframed one keeps its own selection and panel.
  await expect(lists.nth(1).getByRole('tab', { name: 'Tally sheet' })).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByRole('tabpanel', { name: 'Tally sheet' })).toBeVisible()

  // Keyboard in the unframed one: End and Home jump to the ends, Space chooses.
  const unframed = lists.nth(1)
  await unframed.getByRole('tab', { name: 'Tally sheet' }).focus()
  await page.keyboard.press('End')
  const notes = unframed.getByRole('tab', { name: 'Notes' })
  await expect(notes).toBeFocused()
  await expect(notes).toHaveAttribute('aria-selected', 'false')
  await page.keyboard.press(' ')
  await expect(notes).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Home')
  await expect(unframed.getByRole('tab', { name: 'Tally sheet' })).toBeFocused()
  await expect(notes).toHaveAttribute('aria-selected', 'true')
  // The joined one is untouched.
  await expect(receipt).toHaveAttribute('aria-selected', 'true')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('frames opens the unframed header menu for its selected sheet', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  // nth(1): the second header in DOM order is the unframed one.
  const unframed = demo.getByRole('tablist', { name: 'Harvest records' }).nth(1)
  const notes = unframed.getByRole('tab', { name: 'Notes' })
  await notes.click()
  await expect(notes).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByText(/weigh the herbs too/)).toBeVisible()

  // nth(1): the unframed header's trigger, the second in DOM order.
  const trigger = demo.getByRole('button', { name: 'More actions' }).nth(1)
  await trigger.click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.getByRole('menuitem')).toHaveText(['Download Notes (PDF)'])
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()

  // The joined header's menu names its own selection, opened from the keyboard.
  const joinedTrigger = demo.getByRole('button', { name: 'More actions' }).first()
  await joinedTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menu').getByRole('menuitem')).toHaveText(['Download Tally sheet (PDF)'])
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(joinedTrigger).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
