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
  // fallback. The tabs and code actions are disabled until then, so wait for both before
  // interacting: a one-file demo has no tabs.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  await expect(
    demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first(),
  ).toBeEnabled({ timeout: 30000 })
  // The rendered demo, apart from the code panel. `__preview` is a CSS Module class whose local
  // name is stable across builds; only its hash suffix changes.
  return demo.locator('[class*="__preview"]').first()
}

// Card title links point at the demo's own anchor; clear it so the next activation is observable.
async function clearHash(page: Page) {
  await page.evaluate(() => history.replaceState(null, '', location.pathname + location.search))
  await expect(page).not.toHaveURL(/#/)
}

test('kinds labels each grid by its header and lists its cards', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  // Editorial: the `header` props object renders a band SectionHeader (h2) that labels the section.
  const programs = preview.getByRole('region', { name: 'Get outside' })
  await expect(programs).toBeVisible()
  await expect(programs.getByRole('heading', { level: 2, name: 'Get outside' })).toBeVisible()
  await expect(programs.getByText('Programs', { exact: true })).toBeVisible()
  // One list per grid: CardGridList is a `ul`, one `li` per card, in source order.
  await expect(programs.getByRole('list')).toHaveCount(1)
  const programItems = programs.getByRole('list').getByRole('listitem')
  await expect(programItems).toHaveText([
    /^Spring bird count\s*Program · May\s*Volunteers tally migrants along the river trail\.$/,
    /^Meadow restoration\s*Program · All year\s*Three seasons of native seed and patience\.$/,
    /^Night walk\s*Event · Fridays\s*Owls, moths and the smell of wet leaves\.$/,
  ])
  for (const title of ['Spring bird count', 'Meadow restoration', 'Night walk']) {
    await expect(programs.getByRole('link', { name: title })).toHaveAttribute('href', '#kinds')
  }
  // The footer's "See all" sits outside the list.
  const seeAll = programs.getByRole('link', { name: /See all programs/ })
  await expect(seeAll).toBeVisible()
  await expect(seeAll).toHaveAttribute('href', '#kinds')
  await expect(programs.getByRole('listitem').filter({ has: seeAll })).toHaveCount(0)

  // Compact: a SectionHeader element (module level, h3), labelled through aria-labelledby.
  const species = preview.getByRole('region', { name: 'On the preserve' })
  await expect(species).toBeVisible()
  await expect(species).toHaveAttribute('aria-labelledby', 'card-grid-species')
  await expect(species.getByRole('heading', { level: 3, name: 'On the preserve' })).toHaveAttribute(
    'id',
    'card-grid-species',
  )
  await expect(species.getByRole('list')).toHaveCount(1)
  await expect(species.getByRole('list').getByRole('listitem')).toHaveText([
    /^Barred owl\s*Seen this week$/,
    /^Wood thrush\s*Seen this week$/,
    /^Red eft\s*Seen this week$/,
    /^Pawpaw\s*Seen this week$/,
  ])
  // The compact grid has no footer link.
  await expect(species.getByRole('link', { name: /See all/ })).toHaveCount(0)

  // Each grid is a section of its own; the cards never mix between them.
  await expect(preview.getByRole('region')).toHaveCount(2)
  await expect(programs.getByRole('link', { name: 'Barred owl' })).toHaveCount(0)
  await expect(species.getByRole('link', { name: 'Night walk' })).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds card and footer links activate by keyboard and pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  const programs = preview.getByRole('region', { name: 'Get outside' })
  const species = preview.getByRole('region', { name: 'On the preserve' })

  await clearHash(page)
  await programs.getByRole('link', { name: 'Meadow restoration' }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#kinds$/)

  await clearHash(page)
  await species.getByRole('link', { name: 'Red eft' }).click()
  await expect(page).toHaveURL(/#kinds$/)

  await clearHash(page)
  const seeAll = programs.getByRole('link', { name: /See all programs/ })
  await seeAll.focus()
  await expect(seeAll).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#kinds$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

// Both grid kinds with their headers: the richest view of cards in a grid.
test('kinds makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
