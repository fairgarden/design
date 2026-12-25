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

async function open(page: import('@playwright/test').Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo
}

test('tiers shows three plans with the recommended one first and chosen', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  const group = demo.getByRole('radiogroup', { name: 'Membership level' })
  await expect(group).toBeVisible()

  const names = demo.getByRole('heading', { level: 3 })
  await expect(names).toHaveText(['Steward', 'Member', 'Patron'])

  const tiers = group.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3 }) })
  await expect(tiers).toHaveCount(3)
  const tier = (name: string) => tiers.filter({ has: page.getByRole('heading', { level: 3, name }) })

  // Only the recommended tier carries the badge.
  await expect(demo.getByText('Recommended', { exact: true })).toHaveCount(1)
  await expect(tier('Steward').getByText('Recommended', { exact: true })).toBeVisible()

  // Each price is a `data` element with its machine-readable value and a period.
  for (const [name, amount] of [['Steward', '120'], ['Member', '45'], ['Patron', '500']]) {
    const price = tier(name).locator(`data[value="${amount}"]`)
    await expect(price).toHaveText(new RegExp(`^\\$${amount}\\s+/ year$`))
  }

  // Features are lists.
  await expect(tier('Steward').getByRole('listitem')).toHaveText([
    'Everything in Member',
    'Two guided walks',
    'Crew-day priority',
  ])
  await expect(tier('Member').getByRole('listitem')).toHaveText(['Free parking', 'Quarterly newsletter'])

  // Nothing paid for is chosen in advance, and the sold-out plan is disabled and says so.
  const steward = group.getByRole('radio', { name: 'Choose Steward' })
  const member = group.getByRole('radio', { name: 'Choose Member' })
  const patron = group.getByRole('radio', { name: 'Choose Patron' })
  await expect(group.getByRole('radio')).toHaveCount(3)
  await expect(steward).not.toBeChecked()
  await expect(member).not.toBeChecked()
  await expect(patron).toBeDisabled()
  await expect(tier('Patron').getByText('Unavailable', { exact: true })).toBeVisible()
  await expect(tier('Patron').getByText('Sold out for this season.')).toBeVisible()

  await expect(
    demo.getByText('Prices as of September 1, 2026 (hemlockravine.org/join)', { exact: true }),
  ).toBeVisible()
  await expect(demo.getByRole('button', { name: 'Join Now' })).toBeEnabled()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('tiers chooses a plan by keyboard and pointer, never the unavailable one', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  const group = demo.getByRole('radiogroup', { name: 'Membership level' })
  const steward = group.getByRole('radio', { name: 'Choose Steward' })
  const member = group.getByRole('radio', { name: 'Choose Member' })
  const patron = group.getByRole('radio', { name: 'Choose Patron' })

  // Keyboard: arrows move the choice within the group.
  await steward.focus()
  await expect(steward).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(member).toBeFocused()
  await expect(member).toBeChecked()
  await expect(steward).not.toBeChecked()
  await page.keyboard.press('ArrowUp')
  await expect(steward).toBeFocused()
  await expect(steward).toBeChecked()

  // Pointer: the label row is the hit area.
  await group.getByText('Choose Member', { exact: true }).click()
  await expect(member).toBeChecked()
  await expect(steward).not.toBeChecked()

  // The disabled plan cannot be chosen. Keyboard: arrowing past Member skips Patron.
  await member.focus()
  await page.keyboard.press('ArrowDown')
  await expect(patron).not.toBeChecked()
  await expect(patron).not.toBeFocused()
  await member.click()
  await expect(member).toBeChecked()
  // Pointer: `force` because Playwright refuses to click a disabled control; the point is that
  // a press on it does nothing.
  await group.getByText('Choose Patron', { exact: true }).click({ force: true })
  await expect(patron).not.toBeChecked()
  await expect(member).toBeChecked()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('a chosen tier has the edge of any chosen card, and the recommended one keeps its frame', async ({ page }) => {
  const demo = await open(page)
  const group = demo.getByRole('radiogroup', { name: 'Membership level' })
  const edges = (name: string) =>
    group
      .getByRole('article')
      .filter({ has: page.getByRole('heading', { level: 3, name }) })
      .evaluate((card) => {
        const frame = getComputedStyle(card, '::after')
        const face = getComputedStyle(card.firstElementChild!)
        return { frame: frame.borderTopWidth, frameColor: frame.borderTopColor, face: face.borderTopWidth, faceColor: face.borderTopColor }
      })

  await group.getByText('Choose Steward', { exact: true }).click()
  await expect(group.getByRole('radio', { name: 'Choose Steward' })).toBeChecked()
  const recommendedChosen = await edges('Steward')
  expect(recommendedChosen.frame).toBe('3px')
  expect(await edges('Member')).toMatchObject({ frame: '0px', face: '1px' })

  await group.getByText('Choose Member', { exact: true }).click()
  await expect(group.getByRole('radio', { name: 'Choose Member' })).toBeChecked()
  const chosen = await edges('Member')
  expect(chosen).toMatchObject({ frame: '0px', face: '2px' })
  // The chosen edge's color is the frame's while the recommended tier is the chosen one, and only then.
  expect(recommendedChosen.frameColor).toBe(chosen.faceColor)
  const recommended = await edges('Steward')
  expect(recommended.frame).toBe('3px')
  expect(recommended.frameColor).not.toBe(chosen.faceColor)
})

test('tiers matrix is a named, focusable table of seedling prices', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  // The scroll wrapper is a focusable region so keyboards can scroll a wide matrix.
  const region = demo.getByRole('region', { name: 'Seedling prices' })
  await expect(region).toHaveAttribute('tabindex', '0')
  await region.focus()
  await expect(region).toBeFocused()

  const table = region.getByRole('table')
  await expect(table.getByRole('columnheader')).toHaveText(['Species', 'Retail', 'Wholesale'])
  await expect(table.getByRole('rowheader')).toHaveText(['Pawpaw', 'Serviceberry', 'Minimum order'])
  await expect(table.getByRole('row')).toHaveCount(4)

  const row = (name: string) => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name }) })
  await expect(row('Pawpaw').getByRole('cell')).toHaveCount(2)
  // Cells follow the column headers: index 0 is Retail, 1 is Wholesale.
  await expect(row('Pawpaw').getByRole('cell').nth(0)).toContainText('$18')
  await expect(row('Pawpaw').getByRole('cell').nth(1)).toContainText('$11')
  await expect(row('Serviceberry').getByRole('cell').nth(0)).toContainText('$14')
  await expect(row('Serviceberry').getByRole('cell').nth(1)).toContainText('$9')
  await expect(row('Minimum order').getByRole('cell').nth(1)).toContainText('25')
  // Minimum order sits in the total row (tfoot).
  await expect(table.locator('tfoot').getByRole('rowheader')).toHaveText('Minimum order')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('tiers makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
