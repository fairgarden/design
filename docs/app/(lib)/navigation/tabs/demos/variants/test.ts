import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('variants moves between tabs with the arrow keys and chooses with Enter', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting. (The code's
  // tabs: the preview has a disabled tab of its own.)
  await expect(
    demo.getByRole('tablist', { name: 'Files' }).locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })

  const preview = demo.locator('[class*="__preview"]')
  const tablist = preview.getByRole('tablist').filter({ has: page.getByRole('tab', { name: 'Overview' }) })
  await expect(tablist).toHaveCount(1)
  const overview = tablist.getByRole('tab', { name: 'Overview' })
  const access = tablist.getByRole('tab', { name: 'Trails and access' })
  const stewardship = tablist.getByRole('tab', { name: 'Stewardship' })

  // Pointer: a click chooses the tab and shows its panel alone.
  await access.click()
  await expect(access).toHaveAttribute('aria-selected', 'true')
  await expect(preview.getByText('Four marked trails, open dawn to dusk. Dogs on leash.')).toBeVisible()
  await expect(preview.getByText('312 acres of wet meadow and oak savanna, protected since 1998.')).toBeHidden()
  await overview.click()
  await expect(overview).toHaveAttribute('aria-selected', 'true')

  // Roving focus: the list is one Tab stop, held by the selected tab.
  await expect(overview).toHaveAttribute('tabindex', '0')
  await expect(access).toHaveAttribute('tabindex', '-1')

  // Arrows move focus; Enter or Space chooses (manual activation).
  await page.keyboard.press('ArrowRight')
  await expect(access).toBeFocused()
  await expect(access).toHaveAttribute('aria-selected', 'false')
  await expect(preview.getByText('312 acres of wet meadow and oak savanna, protected since 1998.')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(access).toHaveAttribute('aria-selected', 'true')
  await expect(overview).toHaveAttribute('aria-selected', 'false')
  await expect(preview.getByText('Four marked trails, open dawn to dusk. Dogs on leash.')).toBeVisible()

  // Home and End jump to the ends without choosing; Space chooses.
  await page.keyboard.press('End')
  await expect(stewardship).toBeFocused()
  await expect(stewardship).toHaveAttribute('aria-selected', 'false')
  await page.keyboard.press('Space')
  await expect(stewardship).toHaveAttribute('aria-selected', 'true')
  await expect(preview.getByText(/Volunteers pull invasive buckthorn/)).toBeVisible()
  await page.keyboard.press('Home')
  await expect(overview).toBeFocused()
  await expect(stewardship).toHaveAttribute('aria-selected', 'true')

  // A disabled tab is never chosen by pointer.
  const long = preview.getByRole('tablist').filter({ has: page.getByRole('tab', { name: 'Easements' }) })
  const archive = long.getByRole('tab', { name: 'Archive' })
  await expect(archive).toHaveAttribute('aria-disabled', 'true')
  await archive.click({ force: true }) // force: Playwright refuses to click a disabled tab; the click must be ignored.
  await expect(archive).toHaveAttribute('aria-selected', 'false')
  await expect(long.getByRole('tab', { name: 'Easements' })).toHaveAttribute('aria-selected', 'true')

  // A working demo mounts and renders its content without throwing.
  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      // Tall enough that the preview is on screen whole.
      test.use({ viewport: { width, height: 1400 }, colorScheme, reducedMotion: 'reduce' })

      test('variants matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(route)
        const demo = page.locator('.demo').first()
        // The preview remounts, losing its state, when the demo's code content replaces the loading
        // fallback. The tabs are disabled until then, so wait for them before interacting. (The
        // code's tabs: the preview has a disabled tab of its own.)
        await expect(
          demo
            .getByRole('tablist', { name: 'Files' })
            .locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
        ).toHaveCount(0, { timeout: 30000 })
        // The Demo's preview surface, the container the rendered demo sits in, without its
        // code (a CSS Module class, whose local name is stable across builds).
        const preview = demo.locator('[class*="__preview"]').first()
        await page.evaluate(() => document.fonts.ready)

        await expect(preview).toHaveScreenshot(`variants-${width}-${colorScheme}.png`)
      })
    })
  }
}
