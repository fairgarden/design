import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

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
  return { demo: demo.locator('[class*="_preview"]').first(), pageErrors }
}

test('split sets the text beside the captioned photo on the night band', async ({ page }) => {
  const { demo, pageErrors } = await openDemo(page)

  const hero = demo.locator('header')
  await expect(hero).toHaveCount(1)
  await expect(hero).toHaveAttribute('data-ground', 'night')
  await expect(hero).toHaveAttribute('data-theme', 'dark')

  // Wayfinding: the Breadcrumb with its parent link and the current page.
  // first(): the Breadcrumb renders its one-line and collapsed staircase layouts; CSS shows one.
  const breadcrumb = hero.getByRole('navigation', { name: 'Breadcrumb' })
  await expect(breadcrumb).toBeVisible()
  await expect(breadcrumb.getByRole('link', { name: 'Programs' }).first()).toHaveAttribute(
    'href',
    '#split',
  )
  await expect(breadcrumb.locator('[aria-current="page"]').first()).toHaveText('Farmland')

  const title = demo.getByRole('heading', { level: 1 })
  await expect(title).toHaveCount(1)
  await expect(title).toHaveText('Keeping farms in farming')
  await expect(
    hero.getByText('Easements that let a family keep working the land, and keep it open for good.'),
  ).toBeVisible()
  await expect(hero.getByRole('button', { name: 'Talk to Us' })).toBeEnabled()

  // The photo is its own figure, never under the text, with its caption and media Button.
  const figure = hero.getByRole('figure')
  await expect(figure).toHaveCount(1)
  await expect(figure.getByRole('heading')).toHaveCount(0)
  await expect(
    figure.getByRole('img', { name: 'A family walking a hayfield at the edge of a wood' }),
  ).toBeVisible()
  await expect(figure.locator('figcaption')).toHaveText('The Okafor farm, Wisconsin. Photo: J. Lee')
  const enlarge = figure.getByRole('button', { name: 'Enlarge the Photo' })
  await expect(enlarge).toBeEnabled()
  // The media Button sits in a night face.
  await expect(figure.locator(`[data-ground="night"]${GROUND}`)).toContainText('Enlarge the Photo')

  // The rail, and its trail in the paper seam below.
  const rail = hero.getByRole('link', { name: /Explore the garden/ })
  await expect(rail).toHaveCount(1)
  await expect(rail).toHaveAttribute('href', '#split')
  const seam = demo.locator('header + [data-ground="paper"]')
  await expect(seam).toHaveCount(1)
  await expect(seam.locator('svg[aria-hidden="true"]')).toHaveCount(1)
  await expect(demo.getByText('The trail lands in this band, in its accent.')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('split reaches its controls by keyboard and follows the rail by pointer', async ({ page }) => {
  const { demo, pageErrors } = await openDemo(page)
  const hero = demo.locator('header')

  const action = hero.getByRole('button', { name: 'Talk to Us' })
  await action.focus()
  await expect(action).toBeFocused()

  const enlarge = hero.getByRole('button', { name: 'Enlarge the Photo' })
  await enlarge.focus()
  await expect(enlarge).toBeFocused()

  const rail = hero.getByRole('link', { name: /Explore the garden/ })
  await rail.focus()
  await expect(rail).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#split$/)

  // Clear the hash so the pointer follow below is not satisfied by the keyboard one.
  await page.evaluate(() => history.replaceState(null, '', location.pathname))
  await hero.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Programs' }).first().click()
  await expect(page).toHaveURL(/#split$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('split makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
