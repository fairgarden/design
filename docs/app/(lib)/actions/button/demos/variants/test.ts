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
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  const preview = demo.locator('[class*="__preview"]').first()
  return { demo, preview, status: preview.locator('[aria-live="polite"]') }
}

test('variants shows the three variants, four sizes, icon, icon-only and disabled buttons', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const { demo, preview, status } = await openDemo(page)
  await expect(demo.getByRole('tab', { name: 'ButtonVariants.tsx' })).toBeVisible()

  await expect(preview.getByRole('button')).toHaveCount(10)

  // Variants (CSS Module local names, stable across builds).
  await expect(preview.getByRole('button', { name: 'Donate Now' })).toHaveClass(/solid/)
  await expect(preview.getByRole('button', { name: 'Learn More' })).toHaveClass(/outline/)
  await expect(preview.getByRole('button', { name: 'See All Trails' })).toHaveClass(/(__|_)text(__|_|\s|$)/)
  // The text button's chevron trails the label and stays out of the name.
  await expect(preview.getByRole('button', { name: 'See All Trails', exact: true })).toBeVisible()

  // Sizes.
  for (const [name, size] of [['Small', 'sm'], ['Medium', 'md'], ['Large', 'lg'], ['Extra Large', 'xl']]) {
    await expect(preview.getByRole('button', { name, exact: true })).toHaveClass(new RegExp(`(__|_)${size}(\\s|$)`))
  }

  // Icon-only: the children become the accessible name, the glyph is the only thing drawn.
  const search = preview.getByRole('button', { name: 'Search', exact: true })
  await expect(search).toBeVisible()
  await expect(search).toHaveClass(/iconOnly/)
  await expect(preview.getByRole('button', { name: 'Download Map', exact: true })).toBeVisible()

  await expect(preview.getByRole('button', { name: 'Sold Out', exact: true })).toBeDisabled()
  await expect(status).toHaveText('Clicked 0 times')

  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

test('variants counts presses by pointer and keyboard, and the disabled button ignores them', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const { preview, status } = await openDemo(page)

  await preview.getByRole('button', { name: 'Donate Now' }).click()
  await expect(status).toHaveText('Clicked 1 time')

  const learn = preview.getByRole('button', { name: 'Learn More' })
  await learn.focus()
  await page.keyboard.press('Enter')
  await expect(status).toHaveText('Clicked 2 times')
  // Tab moves on to the text button; Space presses it.
  await page.keyboard.press('Tab')
  await expect(preview.getByRole('button', { name: 'See All Trails' })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(status).toHaveText('Clicked 3 times')

  await preview.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(status).toHaveText('Clicked 4 times')

  // The disabled button is out of the tab order: Tab from Search leaves the preview.
  const soldOut = preview.getByRole('button', { name: 'Sold Out', exact: true })
  await page.keyboard.press('Tab')
  await expect(soldOut).not.toBeFocused()
  // Forced past Playwright's actionability check to prove the disabled button ignores activation.
  await soldOut.click({ force: true })
  await expect(status).toHaveText('Clicked 4 times')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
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

        await expect(preview).toHaveScreenshot(`variants-${width}-${colorScheme}.png`)
      })
    })
  }
}

// The three variants, four sizes and the icon buttons: the variety at a glance.
test('variants makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
