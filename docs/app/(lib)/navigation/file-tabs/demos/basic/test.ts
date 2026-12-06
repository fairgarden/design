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
  await expect(demo.getByRole('button', { name: /^(Copy .* source|Copy code|More actions)$/ }).first()).toBeEnabled({
    timeout: 30000,
  })
  return demo.locator('[class*="__preview"]').first()
}

test('basic switches its documents by pointer, and selecting never moves the row', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  const tablist = demo.getByRole('tablist', { name: 'Lease packet' })
  const tabs = tablist.getByRole('tab')
  await expect(tabs).toHaveText(['Lease', 'Plot map', 'Garden rules'])
  const lease = tablist.getByRole('tab', { name: 'Lease' })
  const map = tablist.getByRole('tab', { name: 'Plot map' })
  await expect(lease).toHaveAttribute('aria-selected', 'true')
  const panel = demo.getByRole('tabpanel')
  await expect(panel).toHaveAccessibleName('Lease')
  await expect(panel.getByRole('heading', { name: 'Plot lease, 2026 season' })).toBeVisible()

  // Each label reserves its bold width, so choosing a tab leaves every label where it was. (The
  // tabs' own boxes change shape as the selected one takes the front; the labels are the row.)
  const labels = tablist.locator('[data-label]')
  const before = await Promise.all((await labels.all()).map((label) => label.boundingBox()))
  await map.click()
  await expect(map).toHaveAttribute('aria-selected', 'true')
  await expect(lease).toHaveAttribute('aria-selected', 'false')
  await expect(panel).toHaveAccessibleName('Plot map')
  await expect(panel.getByRole('heading', { name: 'Where plot 14 is' })).toBeVisible()
  await expect(demo.getByText(/Plot 14 at Riverbend/)).toHaveCount(0)
  const after = await Promise.all((await labels.all()).map((label) => label.boundingBox()))
  for (const [index, box] of after.entries()) {
    expect(box?.x, `label ${index} should not move`).toBeCloseTo(before[index]!.x, 0)
    expect(box?.width, `label ${index} should not resize`).toBeCloseTo(before[index]!.width, 0)
  }

  // The state reads by weight too: the selected label is bold, the others are not.
  const weight = (tab: typeof map) =>
    tab.locator('[data-label]').evaluate((label) => Number(getComputedStyle(label).fontWeight))
  expect(await weight(map)).toBeGreaterThan(await weight(lease))

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic moves focus with the arrows and selects only on Enter or Space', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  const tablist = demo.getByRole('tablist', { name: 'Lease packet' })
  const lease = tablist.getByRole('tab', { name: 'Lease' })
  const map = tablist.getByRole('tab', { name: 'Plot map' })
  const rules = tablist.getByRole('tab', { name: 'Garden rules' })
  const panel = demo.getByRole('tabpanel')

  // Roving focus: only the selected tab is in the tab order.
  await expect(lease).toHaveAttribute('tabindex', '0')
  await expect(map).toHaveAttribute('tabindex', '-1')
  await expect(rules).toHaveAttribute('tabindex', '-1')

  // Manual activation: moving focus never swaps the document.
  await lease.focus()
  await page.keyboard.press('ArrowRight')
  await expect(map).toBeFocused()
  await expect(map).toHaveAttribute('aria-selected', 'false')
  await expect(panel).toHaveAccessibleName('Lease')
  await page.keyboard.press('Enter')
  await expect(map).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByRole('heading', { name: 'Where plot 14 is' })).toBeVisible()

  await page.keyboard.press('End')
  await expect(rules).toBeFocused()
  await expect(map).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press(' ')
  await expect(rules).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByText('No synthetic pesticides anywhere in the garden.')).toBeVisible()

  // Focus wraps at the ends; Home and ArrowLeft move back.
  await page.keyboard.press('ArrowRight')
  await expect(lease).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(rules).toBeFocused()
  await page.keyboard.press('Home')
  await expect(lease).toBeFocused()
  await expect(rules).toHaveAttribute('aria-selected', 'true')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic shows a lone document as a label over a plain panel', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  // Only the lease packet is a tablist; the welcome letter is a label with no tab or tabpanel.
  await expect(demo.getByRole('tablist')).toHaveCount(1)
  await expect(demo.getByText('Welcome letter', { exact: true })).toBeVisible()
  await expect(demo.getByRole('tab', { name: 'Welcome letter' })).toHaveCount(0)
  const letter = demo.getByText(/Welcome to Riverbend!/)
  await expect(letter).toBeVisible()
  await expect(demo.getByRole('tabpanel').filter({ has: letter })).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      // Tall enough that the preview is on screen whole.
      test.use({ viewport: { width, height: 1400 }, colorScheme, reducedMotion: 'reduce' })

      test('basic matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(route)
        const demo = page.locator('.demo').first()
        // The preview remounts, losing its state, when the demo's code content replaces the loading
        // fallback. The tabs are disabled until then, so wait for them before interacting.
        await expect(
          demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
        ).toHaveCount(0, { timeout: 30000 })
        // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
        await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
        // The Demo's preview surface, the container the rendered demo sits in, without its
        // code (a CSS Module class, whose local name is stable across builds).
        const preview = demo.locator('[class*="__preview"]').first()
        await page.evaluate(() => document.fonts.ready)

        await expect(preview).toHaveScreenshot(`basic-${width}-${colorScheme}.png`)
      })
    })
  }
}
