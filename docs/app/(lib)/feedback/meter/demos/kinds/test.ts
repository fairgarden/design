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
  // The preview remounts when the demo's code content replaces the loading fallback. The tabs
  // are disabled until then, so wait for them before asserting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // Scope assertions to the Demo's preview surface (a CSS Module class, whose local name is
  // stable across builds), so the code panel never matches.
  return { demo: demo.locator('[class*="__preview"]').first(), pageErrors }
}

test('kinds labels four meters with their ranges and values', async ({ page }) => {
  const { demo, pageErrors } = await openDemo(page)

  await expect(demo.getByRole('meter')).toHaveCount(4)

  const storage = demo.getByRole('meter', { name: 'Photo storage' })
  await expect(storage).toHaveAttribute('aria-valuenow', '9.4')
  await expect(storage).toHaveAttribute('aria-valuemin', '0')
  await expect(storage).toHaveAttribute('aria-valuemax', '10')
  await expect(storage).toContainText('9.4 of 10 GB')

  const difficulty = demo.getByRole('meter', { name: 'Trail difficulty' })
  await expect(difficulty).toHaveAttribute('aria-valuenow', '2')
  await expect(difficulty).toHaveAttribute('aria-valuemin', '0')
  await expect(difficulty).toHaveAttribute('aria-valuemax', '3')
  // An ordinal meter announces its active stop, not a number.
  await expect(difficulty).toHaveAttribute('aria-valuetext', 'Hard')

  const shifts = demo.getByRole('meter', { name: 'Volunteer shifts' })
  await expect(shifts).toHaveAttribute('aria-valuenow', '3')
  await expect(shifts).toHaveAttribute('aria-valuemax', '5')
  await expect(shifts).toContainText('3 of 5')

  const seeds = demo.getByRole('meter', { name: 'Seed bank' })
  await expect(seeds).toHaveAttribute('aria-valuenow', '72')
  await expect(seeds).toHaveAttribute('aria-valuemax', '100')
  await expect(seeds).toContainText('72')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds draws a threshold and status on the bar, not a color swap', async ({ page }) => {
  const { demo, pageErrors } = await openDemo(page)

  const storage = demo.getByRole('meter', { name: 'Photo storage' })
  // The limit is a tick across the track at 9 of 10, and nearing it is a word the meter is
  // described by. The tick's position is the inline custom property the component sets.
  const tick = storage.locator('[style*="--meter-threshold"]')
  await expect(tick).toHaveCount(1)
  await expect(tick).toHaveAttribute('style', /--meter-threshold:\s*90%/)
  await expect(storage).toContainText('Near limit')
  await expect(storage).toHaveAccessibleDescription(/Near limit/)

  // Only the bar carries a threshold or a status.
  await expect(demo.locator('[style*="--meter-threshold"]')).toHaveCount(1)
  for (const name of ['Trail difficulty', 'Volunteer shifts', 'Seed bank']) {
    await expect(demo.getByRole('meter', { name })).not.toHaveAttribute('aria-describedby', /.+/)
  }

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds shows ordinal stops, step cells and a decorative ring', async ({ page }) => {
  const { demo, pageErrors } = await openDemo(page)

  // Ordinal: one label per stop in order, the active one marked; the list is hidden from
  // assistive technology because the meter's value text already names the stop.
  const difficulty = demo.getByRole('meter', { name: 'Trail difficulty' })
  const stopList = difficulty.locator('ol')
  await expect(stopList).toHaveAttribute('aria-hidden', 'true')
  await expect(stopList.locator('li')).toHaveText(['Easy', 'Moderate', 'Hard', 'Strenuous'])
  // The active stop's label is set apart from the others, which all look alike.
  const look = (label: string) =>
    stopList
      .getByText(label, { exact: true })
      .evaluate((element) => {
        const style = getComputedStyle(element)
        return `${style.color} ${style.fontWeight}`
      })
  const rest = await look('Easy')
  expect(await look('Moderate')).toBe(rest)
  expect(await look('Strenuous')).toBe(rest)
  expect(await look('Hard')).not.toBe(rest)
  // A decorative arrow points at the active stop (index 2).
  const arrow = difficulty.locator('svg[aria-hidden="true"]')
  await expect(arrow).toHaveCount(1)
  await expect(arrow).toHaveAttribute('style', /--meter-stop-index:\s*2\b/)

  // Steps: one empty cell per unit, filled up to the value: three cells share the fill,
  // the last two share the empty look.
  const shifts = demo.getByRole('meter', { name: 'Volunteer shifts' })
  const cells = shifts.locator('span:empty')
  await expect(cells).toHaveCount(5)
  const fills = await cells.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).backgroundColor),
  )
  expect(new Set(fills.slice(0, 3)).size).toBe(1)
  expect(new Set(fills.slice(3)).size).toBe(1)
  expect(fills[3]).not.toBe(fills[0])

  // Ring: a decorative arc beside the value, which stays in text.
  const seeds = demo.getByRole('meter', { name: 'Seed bank' })
  const ring = seeds.locator('svg')
  await expect(ring).toHaveAttribute('aria-hidden', 'true')
  // A full track circle plus the arc, which covers 72 of 100.
  await expect(ring.locator('circle')).toHaveCount(2)
  await expect(ring.locator('circle[stroke-dasharray]')).toHaveAttribute('stroke-dasharray', '72 100')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
