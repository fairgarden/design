import { expect, test, type Page } from '@playwright/test'

/*
 * What is folded away on screen prints (spec §7.7): every panel of Tabs, an
 * Accordion, a Collapsible and an FAQ, on a page that has hydrated and on one
 * whose scripts have not run, where a closed panel is plain `hidden`. Tabs'
 * panels each print under their label, and under the list of them while no
 * script has gathered the labels.
 */
const folds = [
  { what: 'Tabs', route: '/navigation/tabs/demos/variants', panel: '[class*="_preview"] [role="tabpanel"]' },
  { what: 'Accordion', route: '/disclosure/accordion/demos/variants', panel: '[class*="_preview"] [role="region"]' },
  { what: 'Collapsible', route: '/disclosure/collapsible/demos/variants', panel: '[class*="_preview"] [class*="_panel"]' },
  { what: 'FAQ', route: '/disclosure/faq/demos/variants', panel: '[class*="_preview"] [role="region"]' },
  { what: 'an index row', route: '/content/index-rows/demos/event', panel: '[class*="_preview"] [class*="_panel"]' },
]

/** Each panel's height on paper. */
const heights = (page: Page, panel: string) => page.locator(panel).evaluateAll((panels) => panels.map((element) => Math.round(element.getBoundingClientRect().height)))

for (const { what, route, panel } of folds) {
  for (const scripts of ['have run', 'have not run yet']) {
    test(`every panel of ${what} prints where scripts ${scripts}`, async ({ page }) => {
      if (scripts === 'have not run yet') await page.route(/\.js(\?|$)/, (request) => request.abort())
      await page.goto(route)
      if (scripts === 'have run') await expect(page.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
      // Some are closed on screen, or this would prove nothing.
      expect(await page.locator(panel).evaluateAll((panels) => panels.filter((element) => element.hasAttribute('hidden')).length)).toBeGreaterThan(0)
      await page.emulateMedia({ media: 'print' })
      const shown = await heights(page, panel)
      expect(shown.length).toBeGreaterThan(1)
      for (const height of shown) expect(height).toBeGreaterThan(10)
    })
  }
}

test('a tab’s panel prints under its label', async ({ page }) => {
  await page.goto('/navigation/tabs/demos/variants')
  await expect(page.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  await page.emulateMedia({ media: 'print' })
  const labels = page.locator('[class*="_preview"] [role="tabpanel"] > [class*="_printLabel"]')
  expect(await labels.count()).toBe(await page.locator('[class*="_preview"] [role="tabpanel"]').count())
  for (const label of await labels.all()) await expect(label).toBeVisible()
  await expect(labels.first()).toHaveText('Overview')
  // The label heads its panel, and the list of tabs stays off the paper.
  const [top, panel] = await labels.nth(1).evaluate((element) => [element.getBoundingClientRect().top, element.parentElement!.getBoundingClientRect().top])
  expect(top).toBe(panel)
  await expect(page.locator('[class*="_preview"] [role="tablist"]').first()).toBeHidden()
})

for (const scripts of ['have run', 'have not run yet']) {
  test(`the list of Tabs with no panels doesn’t print where scripts ${scripts}`, async ({ page }) => {
    if (scripts === 'have not run yet') await page.route(/\.js(\?|$)/, (request) => request.abort())
    await page.goto('/states', { waitUntil: 'networkidle' })
    const list = page.locator('[role="tablist"]', { hasText: 'Month' })
    await expect(list).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(list).toBeHidden()
  })
}

for (const scripts of ['are off', 'have not run yet']) {
  test.describe(`where scripts ${scripts}`, () => {
    test.use({ javaScriptEnabled: scripts === 'have not run yet' })

    test('the list prints as the names of the panels under it', async ({ page }) => {
      await page.route(/\.js(\?|$)/, (request) => request.abort())
      await page.goto('/navigation/tabs/demos/variants')
      await page.emulateMedia({ media: 'print' })
      for (const panel of await page.locator('[class*="_preview"] [role="tabpanel"]').all()) await expect(panel).toBeVisible()
      await expect(page.locator('[class*="_preview"] [role="tablist"]').first()).toBeVisible()
      await expect(page.getByRole('tab', { name: 'Stewardship' }).first()).toBeVisible()
    })
  })
}
