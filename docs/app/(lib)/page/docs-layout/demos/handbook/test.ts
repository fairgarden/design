import path from 'node:path'
import { test, expect } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('handbook renders a docs page frame', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })

  // Scope to the preview surface: the code panel carries the same strings.
  const preview = demo.locator('[class*="_preview"]').first()

  // The main landmark carries the skip target id, the page's single h1 and its sections.
  const main = preview.getByRole('main')
  await expect(main).toBeVisible()
  await expect(main).toHaveAttribute('id', 'handbook-main')
  await expect(main.getByRole('heading', { level: 1 })).toHaveText('Composting')
  await expect(main.getByRole('heading', { level: 2, name: 'What goes in' })).toBeVisible()
  await expect(main.getByRole('heading', { level: 3, name: 'Greens' })).toHaveAttribute('id', /.+/)

  // The header: the named logo link and the search trigger.
  await expect(preview.getByRole('link', { name: 'Garden Handbook home' })).toHaveAttribute(
    'href',
    '/handbook',
  )
  await expect(preview.getByRole('button', { name: /Search the handbook/ }).first()).toBeVisible()

  // The page tree, named by its label, marks the current page.
  const tree = preview.getByRole('navigation', { name: 'Handbook' })
  await expect(tree).toBeVisible()
  await expect(tree.locator('[aria-current="page"]')).toHaveCount(1)
  await expect(tree.locator('[aria-current="page"]')).toHaveAttribute('href', '/handbook/composting')

  // The rule beside the tree runs the height of the page, however short the tree is.
  const heights = await main.evaluate((element) => ({
    page: element.getBoundingClientRect().height,
    rule: Number.parseFloat(getComputedStyle(element.parentElement!, '::before').height),
  }))
  expect(heights.rule).toBeCloseTo(heights.page, 0)

  // A working demo mounts and renders its content without throwing.
  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 1400 }, colorScheme, reducedMotion: 'reduce' })

      test('handbook matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(route)
        const demo = page.locator('.demo').first()
        // The demo's code loads after the page, and replaces the loading
        // fallback. The tabs are disabled until then, so wait for them before interacting.
        await expect(
          demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
        ).toHaveCount(0, { timeout: 30000 })
        // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
        await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
        // The Demo's preview surface, the container the rendered demo sits in, without its
        // code (a CSS Module class, whose local name is stable across builds).
        const preview = demo.locator('[class*="_preview"]').first()
        await page.evaluate(() => document.fonts.ready)

        // A whole docs page, several screens long: its frame and first screen are what
        // the layout decides, so the capture stops at the bottom of the window.
        const box = (await preview.boundingBox())!
        const clip = { x: box.x, y: box.y, width: box.width, height: 1400 - box.y }
        await expect(page).toHaveScreenshot(`handbook-${width}-${colorScheme}.png`, { clip })
      })
    })
  }
}

test('handbook makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
