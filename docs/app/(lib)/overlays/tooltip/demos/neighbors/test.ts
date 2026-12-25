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

async function openDemo(page: Page) {
  await page.goto(route)
  const demoRoot = page.locator('.demo').first()
  const demo = demoRoot.locator('[class*="_preview"]').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demoRoot.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demoRoot.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo
}

/**
 * An open tooltip popup: it renders in a portal outside the demo, writes the
 * overlay scope (`white`) and carries Base UI's `data-open` while showing.
 */
function popup(page: Page, text: string) {
  return page.locator('[data-ground="white"][data-open]').filter({ hasText: text })
}

test('neighbors opens each label on keyboard focus and dismisses with Escape', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)

  // Three icon-only Buttons, each with its label.
  const zoomIn = demo.getByRole('button', { name: 'Zoom In', exact: true })
  const zoomOut = demo.getByRole('button', { name: 'Zoom Out', exact: true })
  const reset = demo.getByRole('button', { name: 'Reset View', exact: true })
  await expect(demo.getByRole('button')).toHaveCount(3)

  // Nothing shows until a trigger is focused or hovered.
  await expect(page.locator('[data-ground="white"][data-open]')).toHaveCount(0)

  // Keyboard focus opens the label, whose text equals the control's name.
  await zoomIn.focus()
  await expect(popup(page, 'Zoom In')).toBeVisible()
  await expect(popup(page, 'Zoom In')).toHaveAttribute('data-side', 'top')
  await expect(zoomIn).toHaveAttribute('data-popup-open', '')
  // A tooltip has no tail by default.
  await expect(popup(page, 'Zoom In').locator('[data-side]')).toHaveCount(0)

  // Tabbing to the neighbor swaps the popup.
  await page.keyboard.press('Tab')
  await expect(zoomOut).toBeFocused()
  await expect(popup(page, 'Zoom Out')).toBeVisible()
  await expect(popup(page, 'Zoom In')).toBeHidden()

  // Escape dismisses without moving focus.
  await page.keyboard.press('Escape')
  await expect(popup(page, 'Zoom Out')).toBeHidden()
  await expect(zoomOut).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(reset).toBeFocused()
  await expect(popup(page, 'Reset View')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('neighbors opens on hover, moves between Provider neighbors and closes on leave', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const zoomIn = demo.getByRole('button', { name: 'Zoom In', exact: true })
  const zoomOut = demo.getByRole('button', { name: 'Zoom Out', exact: true })

  await zoomIn.hover()
  // The 500 ms open delay: nothing shows the moment the pointer arrives.
  await expect(page.locator('[data-ground="white"][data-open]')).toHaveCount(0)
  const zoomInPopup = popup(page, 'Zoom In')
  await expect(zoomInPopup).toBeVisible()
  // The popup is the overlay scope, following the page mode without a data-theme.
  await expect(zoomInPopup).toHaveAttribute('data-scheme', 'page')
  await expect(zoomInPopup).not.toHaveAttribute('data-theme')

  // The neighbor in the same Provider takes over.
  await zoomOut.hover()
  await expect(popup(page, 'Zoom Out')).toBeVisible()
  await expect(zoomInPopup).toBeHidden()

  // Leaving the trigger closes it.
  await page.mouse.move(0, 0)
  await expect(popup(page, 'Zoom Out')).toBeHidden()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('neighbors makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    prepare: async ({ page, preview }) => {
      await preview.getByRole('button', { name: 'Zoom Out', exact: true }).hover()
      await expect(popup(page, 'Zoom Out')).toBeVisible()
    },
  })
})
