import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// Ground's own element. Every component root writes data-ground too, so
// the Ground is the one carrying a class of ground.module.css, whose hash
// is NWVyXW: Next names a production CSS module class `<hash>_<name>`.
const GROUND = '[class*="NWVyXW_"]'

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
  return demo.locator('[class*="_preview"]').first()
}

test('straddle shows the royal card across the night band', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)

  // The paper band above follows the page mode; the night band below is always dark.
  await expect(demo.locator(`[data-ground="paper"]${GROUND}`)).toHaveCount(1)
  await expect(demo.locator(`[data-ground="paper"]${GROUND}`)).not.toHaveAttribute('data-theme', /.+/)
  const night = demo.locator(`[data-ground="night"]${GROUND}`)
  await expect(night).toHaveAttribute('data-theme', 'dark')

  const card = night.getByRole('region', { name: 'Get the Latest Garden Stewardship News' })
  await expect(card).toBeVisible()
  // The card is the page's one royal field, always dark.
  const royal = card.locator(`[data-ground="royal"]${GROUND}`)
  await expect(royal).toHaveCount(1)
  await expect(royal).toHaveAttribute('data-theme', 'dark')

  await expect(card.getByRole('textbox', { name: /Email Address/ })).toHaveAttribute(
    'type',
    'email',
  )
  await expect(card.getByRole('textbox', { name: /Postcode/ })).toHaveAttribute(
    'autocomplete',
    'postal-code',
  )
  await expect(card.getByRole('button', { name: 'Sign Up' })).toBeEnabled()
  await expect(card.getByRole('link', { name: 'terms' })).toHaveAttribute(
    'href',
    'https://example.org/terms',
  )
  await expect(night.getByText('The footer continues here.')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('straddle toggles the reading width by pointer and keyboard', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const toggle = demo.getByRole('checkbox', { name: 'Reading page (align to the prose column)' })
  const card = demo.getByRole('region', { name: 'Get the Latest Garden Stewardship News' })

  // `reading` sets the card to the reading measure, a different width from the default card.
  const width = async () => (await card.boundingBox())?.width ?? 0
  await expect(toggle).toBeChecked()
  const readingWidth = await width()

  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await expect.poll(width).not.toBe(readingWidth)

  await toggle.focus()
  await page.keyboard.press('Space')
  await expect(toggle).toBeChecked()
  await expect(toggle).toBeFocused()
  await expect.poll(width).toBe(readingWidth)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('straddle validates the email on submit', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const card = demo.getByRole('region', { name: 'Get the Latest Garden Stewardship News' })
  const error = card.getByText('Enter an email address, like name@example.org.')

  await card.getByRole('button', { name: 'Sign Up' }).click()
  await expect(error).toBeVisible()

  const email = card.getByRole('textbox', { name: /Email Address/ })
  await email.fill('reader@example.org')
  await email.press('Enter')
  await expect(error).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
