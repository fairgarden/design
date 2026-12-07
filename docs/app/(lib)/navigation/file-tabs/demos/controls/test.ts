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

test('controls keeps each column its own selection and menu', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  // Two columns, the same documents and ⋮ trigger in each: nth(0) is the first (wide) column,
  // nth(1) the narrow clipped one, in DOM order.
  const lists = demo.getByRole('tablist', { name: 'Seed library' })
  await expect(lists).toHaveCount(2)
  const triggers = demo.getByRole('button', { name: 'More actions' })
  await expect(triggers).toHaveCount(2)
  for (const index of [0, 1]) {
    await expect(lists.nth(index).getByRole('tab')).toHaveText(['Borrowing rules', 'Catalogue', 'Returns'])
    await expect(lists.nth(index).getByRole('tab', { name: 'Borrowing rules' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  }

  // Choosing in the narrow column leaves the first alone.
  const returns = lists.nth(1).getByRole('tab', { name: 'Returns' })
  await returns.click()
  await expect(returns).toHaveAttribute('aria-selected', 'true')
  await expect(lists.nth(0).getByRole('tab', { name: 'Borrowing rules' })).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByText(/Dry saved seed for two weeks/)).toBeVisible()
  await expect(demo.getByText(/Take up to five seed packets/)).toBeVisible()

  // The keyboard in the first column: arrows move focus only, Enter chooses.
  const borrowing = lists.nth(0).getByRole('tab', { name: 'Borrowing rules' })
  const catalogue = lists.nth(0).getByRole('tab', { name: 'Catalogue' })
  await borrowing.focus()
  await page.keyboard.press('ArrowRight')
  await expect(catalogue).toBeFocused()
  await expect(catalogue).toHaveAttribute('aria-selected', 'false')
  await page.keyboard.press('Enter')
  await expect(catalogue).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByText(/heirloom tomatoes/)).toBeVisible()
  await expect(returns).toHaveAttribute('aria-selected', 'true')

  // The trigger hangs outside the frame and takes no room from the tabs: it starts past the
  // last tab's label, in both columns.
  for (const index of [0, 1]) {
    const label = await lists.nth(index).locator('[data-label]').last().boundingBox()
    const ear = await triggers.nth(index).boundingBox()
    expect(ear!.x, `column ${index}'s trigger should sit past its tabs`).toBeGreaterThanOrEqual(label!.x + label!.width)
    await expect(triggers.nth(index)).toBeInViewport({ ratio: 1 })
  }

  // Its menu names the selected document; the arrows move through the items, Escape closes.
  const trigger = triggers.nth(1)
  await trigger.focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  await expect(menu.getByRole('menuitem')).toHaveText(['Print Returns', 'Download Returns (PDF)', 'Copy link'])
  // Opened by the keyboard, the menu focuses its first item; ArrowDown moves to the next.
  await expect(menu.getByRole('menuitem', { name: 'Print Returns' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menu.getByRole('menuitem', { name: 'Download Returns (PDF)' })).toBeFocused()
  await page.keyboard.press('End')
  await expect(menu.getByRole('menuitem', { name: 'Copy link' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()

  // The first column's menu names its own document, opened by pointer.
  await triggers.nth(0).click()
  await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('menuitem', { name: 'Print Catalogue' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(triggers.nth(0)).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('copying', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] })

  test('controls copies the link from its menu and confirms in a toast', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))
    const demo = await open(page)

    await demo.getByRole('button', { name: 'More actions' }).first().click()
    await page.getByRole('menuitem', { name: 'Copy link' }).click()
    await expect(page.getByRole('menu')).toBeHidden()

    const toasts = page.getByRole('region', { name: 'Notifications' })
    await expect(toasts).toContainText('Link copied')
    await expect(demo.getByText('Link copied')).toHaveCount(0)
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/#controls$/)

    expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
  })
})
