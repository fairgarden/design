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
  return { demo, pageErrors }
}

test('framed standalone route renders the banner inline in the preview, above its two file tabs', async ({ page }) => {
  const { demo, pageErrors } = await openDemo(page)

  // The live preview (a CSS Module class; its local name is stable across builds). The standalone
  // route renders the demo without `frame`, so the banner is inline, not in an iframe.
  const preview = demo.locator('[class*="__preview"]').first()
  await expect(preview.locator('iframe')).toHaveCount(0)
  await expect(preview.getByText('Saturday', { exact: true })).toBeVisible()
  await expect(preview.getByText('Twelve volunteers are planting the orchard.')).toBeVisible()
  const join = preview.getByRole('button', { name: 'Join the Crew' })
  await expect(join).toBeVisible()
  await join.focus()
  await expect(join).toBeFocused()

  const files = demo.getByRole('tablist', { name: 'Files' })
  await expect(files.getByRole('tab')).toHaveCount(2)
  const source = files.getByRole('tab', { name: /CrewBanner\.tsx/ })
  const styles = files.getByRole('tab', { name: /crew-banner\.module\.css/ })
  await expect(source).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByRole('tabpanel')).toContainText('export function CrewBanner()')

  // The preview sits above the code.
  const previewBox = (await preview.boundingBox())!
  const filesBox = (await files.boundingBox())!
  expect(previewBox.y + previewBox.height).toBeLessThanOrEqual(filesBox.y + 1)

  // Arrow keys move between the file tabs; Enter selects.
  await source.focus()
  await page.keyboard.press('ArrowRight')
  await expect(styles).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(styles).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByRole('tabpanel')).toContainText('.banner')
  // Pointer selects too.
  await source.click()
  await expect(source).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByRole('tabpanel')).toContainText('export function CrewBanner()')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('with frame, the docs page renders the preview route in a sized iframe with a Full page link', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  // The docs page passes `frame`: the preview is an iframe of `/preview<route>`, edge to edge.
  const previewRoute = `/preview${route}`
  await page.goto(route.replace(/\/demos\/[^/]+$/, ''))
  const frame = page.getByTitle('Custom preview: live demo')
  // The frame loads lazily; bring it into view.
  await frame.scrollIntoViewIfNeeded()
  await expect(frame).toHaveAttribute('src', previewRoute)
  // `data-ready` marks that the framed page reported its height, which sizes the frame.
  await expect(frame).toHaveAttribute('data-ready', '', { timeout: 30000 })
  const height = await frame.evaluate((el) => el.style.getPropertyValue('--frame-block-size'))
  expect(parseFloat(height)).toBeGreaterThan(0)

  // The banner renders inside the frame's own document, not the docs page.
  const inner = frame.contentFrame()
  await expect(inner.getByText('Twelve volunteers are planting the orchard.')).toBeVisible()
  await expect(inner.getByRole('button', { name: 'Join the Crew' })).toBeVisible()

  // The frame lives in the Demo's preview, and "Full page" opens the preview route.
  const demo = page.locator('.demo').filter({ has: frame })
  await expect(demo.locator('[class*="__preview"]').first().getByTitle('Custom preview: live demo')).toBeVisible()
  await expect(demo.getByRole('link', { name: 'Full page' })).toHaveAttribute('href', previewRoute)

  expect(pageErrors, 'the page should run without uncaught errors').toEqual([])
})

test('framed makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
