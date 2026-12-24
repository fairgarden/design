import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('the bar travels to a tab picked, and at no other time', async ({ page }) => {
  // Every transition the page starts on a bar, from before anything is drawn.
  await page.addInitScript(() => {
    const runs: string[] = []
    Object.assign(window, { runs })
    document.addEventListener('transitionrun', (event) => {
      if ((event.target as Element).className.toString().includes('_indicator')) runs.push(event.propertyName)
    })
  })
  const runs = () => page.evaluate(() => (window as unknown as { runs: string[] }).runs.length)
  await page.goto(route)
  const demo = page.locator('.demo').first()
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  const preview = demo.locator('[class*="_preview"]').first()
  const list = preview.getByRole('tablist').first()
  const bar = list.locator('[class*="_indicator"]')
  const under = async (name: string) => {
    const [line, tab] = await Promise.all([bar.boundingBox(), list.getByRole('tab', { name }).boundingBox()])
    return line!.x >= tab!.x - 1 && line!.x + line!.width <= tab!.x + tab!.width + 1
  }
  await expect.poll(() => under('Overview')).toBe(true)

  // The row is measured again as it narrows: the bar is simply there.
  await page.setViewportSize({ width: 900, height: 800 })
  await page.waitForTimeout(300)
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.waitForTimeout(300)
  expect(await runs()).toBe(0)
  expect(await under('Overview')).toBe(true)

  await list.getByRole('tab', { name: 'Stewardship' }).click()
  await expect.poll(() => under('Stewardship')).toBe(true)
  const travelled = await runs()
  expect(travelled).toBeGreaterThan(0)
  await expect(page.locator('[data-travel]')).toHaveCount(0)

  // And a resize after a pick is no pick.
  await page.setViewportSize({ width: 900, height: 800 })
  await page.waitForTimeout(300)
  expect(await runs()).toBe(travelled)
  expect(await under('Stewardship')).toBe(true)
})

test('variants moves between tabs with the arrow keys and chooses with Enter', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting. (The code's
  // tabs: the preview has a disabled tab of its own.)
  await expect(
    demo.getByRole('tablist', { name: 'Files' }).locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })

  const preview = demo.locator('[class*="_preview"]')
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
        // The demo's code loads after the page, and replaces the loading
        // fallback. The tabs are disabled until then, so wait for them before interacting. (The
        // code's tabs: the preview has a disabled tab of its own.)
        await expect(
          demo
            .getByRole('tablist', { name: 'Files' })
            .locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
        ).toHaveCount(0, { timeout: 30000 })
        // The Demo's preview surface, the container the rendered demo sits in, without its
        // code (a CSS Module class, whose local name is stable across builds).
        const preview = demo.locator('[class*="_preview"]').first()
        await page.evaluate(() => document.fonts.ready)

        await expect(preview).toHaveScreenshot(`variants-${width}-${colorScheme}.png`)
      })
    })
  }
}
