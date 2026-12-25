import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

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
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

test('triggers opens a hint and a term from the keyboard, and gives focus back', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const hint = demo.getByRole('button', { name: 'About membership tiers', exact: true })
  const term = demo.getByRole('button', { name: 'conservation easement', exact: true })
  await expect(demo.getByRole('button')).toHaveCount(2)
  await expect(hint).toHaveAttribute('aria-expanded', 'false')

  await hint.focus()
  await page.keyboard.press('Enter')
  const tiers = page.getByRole('dialog', { name: 'Membership tiers' })
  await expect(tiers).toBeVisible()
  await expect(tiers).toHaveAccessibleDescription('Every tier has the same vote. Tiers renew each spring.')
  await expect(hint).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(tiers).toBeHidden()
  await expect(hint).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(term).toBeFocused()
  // Dots at rest, and a line for as long as it is open, with the text where it was.
  await expect(term).toHaveCSS('border-bottom-style', 'dotted')
  const height = (await term.boundingBox())!.height
  await page.keyboard.press('Space')
  await expect(term).toHaveCSS('border-bottom-style', 'solid')
  expect((await term.boundingBox())!.height).toBe(height)
  const definition = page.getByRole('dialog', { name: 'Conservation easement' })
  await expect(definition).toContainText('A legal limit on development that stays with the deed.')
  await page.keyboard.press('Escape')
  await expect(definition).toBeHidden()
  await expect(term).toBeFocused()
  await expect(term).toHaveCSS('border-bottom-style', 'dotted')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('triggers opens nothing on hover, and gives the hint a full target', async ({ page }) => {
  const demo = await openDemo(page)
  const hint = demo.getByRole('button', { name: 'About membership tiers', exact: true })
  await hint.hover()
  await page.waitForTimeout(700)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // The glyph is small, and its hit area is 44 px.
  const area = await hint.evaluate((element) => {
    const { width, height } = getComputedStyle(element, '::after')
    return { width, height }
  })
  expect(area).toEqual({ width: '44px', height: '44px' })
})

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test('triggers opens a hint and a term on a tap', async ({ page }) => {
    const demo = await openDemo(page)
    const hint = demo.getByRole('button', { name: 'About membership tiers', exact: true })
    await hint.tap()
    const tiers = page.getByRole('dialog', { name: 'Membership tiers' })
    await expect(tiers).toBeVisible()
    // A second tap closes it again.
    await hint.tap()
    await expect(tiers).toBeHidden()
    await demo.getByRole('button', { name: 'conservation easement', exact: true }).tap()
    await expect(page.getByRole('dialog', { name: 'Conservation easement' })).toBeVisible()
  })
})
