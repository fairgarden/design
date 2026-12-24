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
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The Demo's preview surface, the rendered demo without its code panel (a CSS Module class,
  // whose local name is stable across builds), so source text and code buttons never match.
  return demo.locator('[class*="_preview"]').first()
}

test('variants shows more and less by pointer and keyboard', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  await expect(demo.getByRole('button')).toHaveCount(3)

  // "Show more": four preserves listed, four more held in the closed panel.
  // The trigger's name flips between "Show 4 more" and "Show less", so match either.
  const more = demo.getByRole('button', { name: /^Show (4 more|less)$/ })
  await expect(more).toHaveAccessibleName('Show 4 more')
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(demo.getByRole('listitem')).toHaveCount(4)
  await expect(demo.getByText('Bluestem Prairie')).toBeVisible()
  await expect(demo.getByText('Fox Run')).toBeHidden()

  await more.click()
  await expect(more).toHaveAttribute('aria-expanded', 'true')
  await expect(more).toHaveAccessibleName('Show less')
  await expect(demo.getByRole('listitem')).toHaveCount(8)
  await expect(demo.getByText('Sandhill Flats')).toBeVisible()
  // The open trigger controls the panel that holds the extra preserves.
  const panelId = await more.getAttribute('aria-controls')
  expect(panelId).toBeTruthy()
  await expect(demo.locator(`[id="${panelId}"]`)).toContainText('Fox Run')

  await more.focus()
  await page.keyboard.press('Enter')
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(more).toHaveAccessibleName('Show 4 more')
  await expect(demo.getByRole('listitem')).toHaveCount(4)
  await expect(more).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('variants opens by default and holds a disabled trigger shut', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  // Open by default; no open label, so the label stays.
  const deed = demo.getByRole('button', { name: 'Deed restrictions' })
  const deedCopy = demo.getByText('No subdivision, no new structures, and no removal of native trees.')
  await expect(deed).toHaveAttribute('aria-expanded', 'true')
  await expect(deedCopy).toBeVisible()
  await deed.focus()
  await page.keyboard.press('Space')
  await expect(deed).toHaveAttribute('aria-expanded', 'false')
  await expect(deed).toHaveAccessibleName('Deed restrictions')
  await expect(deedCopy).toBeHidden()
  await expect(deed).toBeFocused()
  await deed.click()
  await expect(deed).toHaveAttribute('aria-expanded', 'true')
  await expect(deedCopy).toBeVisible()

  // Disabled: the trigger is disabled and its panel never opens.
  const survey = demo.getByRole('button', { name: 'Survey records (unavailable)' })
  await expect(survey).toBeDisabled()
  await expect(survey).toHaveAttribute('data-disabled', '')
  await expect(survey).toHaveAttribute('aria-expanded', 'false')
  // force: a disabled button fails Playwright's actionability check; the point is that the
  // click lands and still changes nothing.
  await survey.click({ force: true })
  await expect(survey).toHaveAttribute('aria-expanded', 'false')
  await expect(demo.getByText('Not shown.')).toBeHidden()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('every panel shows, and no trigger promises to open it', async ({ page }) => {
    await page.goto(route)
    const demo = page.locator('[class*="_preview"]').first()
    // A build and a development server name a class differently: both end it in `_panel`.
    const panels = demo.locator('[class$="_panel"], [class*="_panel "]')
    await expect(panels).not.toHaveCount(0)
    for (const panel of await panels.all()) {
      await expect(panel).toBeVisible()
      expect((await panel.boundingBox())!.height).toBeGreaterThan(20)
    }
    await expect(demo.getByRole('button')).toHaveCount(0)
  })
})

test('variants makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
