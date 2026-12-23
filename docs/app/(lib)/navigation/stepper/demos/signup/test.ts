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

/** The demo's preview surface, once its code has loaded. */
async function openPreview(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The Demo's preview surface, without its code (a stable CSS Module local name).
  return demo.locator('[class*="_preview"]').first()
}

test('an application shows where the person is and lets them go back', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const steps = preview.getByRole('navigation', { name: 'Application steps' })

  await expect(steps.getByText('Step 2 of 4')).toBeVisible()
  await expect(steps.locator('[aria-current="step"]')).toContainText('Contact details')
  // The step's questions follow the steps.
  await preview.getByRole('textbox', { name: 'Email' }).fill('maya@example.org')
  await preview.getByRole('button', { name: 'Next' }).click()
  await expect(steps.locator('[aria-current="step"]')).toContainText('Membership')
  await expect(preview.getByRole('radio', { name: 'Household, $40 a year' })).toBeChecked()
  await preview.getByRole('button', { name: 'Next' }).click()
  await expect(preview.getByText('maya@example.org')).toBeVisible()
  await steps.getByRole('button', { name: 'Done: About you' }).click()
  await expect(steps.getByText('Step 1 of 4')).toBeVisible()
  await expect(preview.getByRole('textbox', { name: 'Full name' })).toHaveValue('Maya Ortiz')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('a step gone back to keeps the focus that pressed it', async ({ page }) => {
  const preview = await openPreview(page)
  const steps = preview.getByRole('navigation', { name: 'Application steps' })
  await steps.getByRole('button', { name: 'Done: About you' }).focus()
  await page.keyboard.press('Enter')
  const current = steps.locator('[aria-current="step"]')
  await expect(current).toContainText('About you')
  // It is a button no longer, so the focus is on the step itself, and Tab goes on from there.
  await expect(current.locator(':focus')).toHaveCount(1)
  await page.keyboard.press('Tab')
  await expect(preview.getByRole('textbox', { name: 'Full name' })).toBeFocused()
})

/** The demo on its docs page, where the page gives it `phone`; the standalone route renders it without. */
async function openOnPage(page: Page) {
  await page.goto(route.replace(/\/demos\/[^/]+$/, ''))
  const demo = page.locator('.demo').first()
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo
}

test('the phone-width toggle narrows the preview, and the steps show their phone layout', async ({ page }) => {
  const demo = await openOnPage(page)
  const preview = demo.locator('[class*="_preview"]').first()
  const steps = preview.getByRole('navigation', { name: 'Application steps' })
  // A step's name, its own box: 1 px while it's hidden for the screen reader only.
  const membership = steps.getByRole('listitem').filter({ hasText: 'Membership' }).locator('[class*="name"]').first()
  expect((await membership.boundingBox())!.width).toBeGreaterThan(1)

  await demo.getByRole('button', { name: 'Phone Width' }).click()
  await expect(demo.getByRole('button', { name: 'Phone Width' })).toHaveAttribute('aria-pressed', 'true')
  // 360 px inside its dashed edges.
  expect(Math.round((await preview.boundingBox())!.width)).toBe(362)
  // Below 640 px of the stepper, only the current step keeps its name.
  await expect.poll(async () => (await membership.boundingBox())!.width).toBeLessThanOrEqual(1)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 900 } })

  test('the phone-width toggle is not shown', async ({ page }) => {
    const demo = await openOnPage(page)
    await expect(demo.getByRole('button', { name: 'Phone Width' })).toBeHidden()
  })
})

test('signup makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
