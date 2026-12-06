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
  // The preview remounts when the demo's code content replaces the loading fallback. With one
  // file there are no tabs; its copy action is disabled until then instead.
  await expect(demo.getByRole('button', { name: 'Copy TableRecords.tsx source' })).toBeEnabled({
    timeout: 30000,
  })
  return demo.locator('[class*="__preview"]').first()
}

const byName = ['Cedar Loop', 'Heron Marsh Boardwalk', 'Meadow Link', 'Old Quarry Climb', 'Prairie Overlook']
const byLength = ['Heron Marsh Boardwalk', 'Meadow Link', 'Cedar Loop', 'Prairie Overlook', 'Old Quarry Climb']

test('records shows the trails with a caption, total and notes', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await openDemo(page)
  const table = preview.getByRole('table')
  await expect(table).toHaveCount(1)
  const caption = table.locator('caption')
  await expect(caption).toContainText('Table 1')
  await expect(caption).toContainText('Trails by length')
  await expect(caption).toContainText('Lengths in kilometres; elevation gain in metres.')

  // Column headers carry scope and the units; the sortable ones are buttons.
  const headers = table.getByRole('columnheader')
  await expect(headers).toHaveCount(4)
  for (const header of await headers.all()) await expect(header).toHaveAttribute('scope', 'col')
  await expect(headers).toHaveText([/Trail/, 'Region', /Length \(km\)/, 'Gain (m)'])
  await expect(table.getByRole('columnheader', { name: 'Region' }).getByRole('button')).toHaveCount(0)

  // Each body row is led by a row header, sorted by name to start.
  const bodyHeaders = table.locator('tbody').getByRole('rowheader')
  await expect(bodyHeaders).toHaveText(byName)
  await expect(bodyHeaders.first()).toHaveAttribute('scope', 'row')

  // A missing measurement is an em dash, never blank; the notes define it.
  const meadow = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Meadow Link' }) })
  await expect(meadow.getByRole('cell').last()).toHaveText(/—$/)
  await expect(preview.getByText('— No measurement yet.')).toBeVisible()
  await expect(preview.getByText('Source: Trail stewardship survey, spring 2026.')).toBeVisible()

  // The foot totals the lengths with fixed decimals.
  const total = table.locator('tfoot').getByRole('row')
  await expect(total.getByRole('rowheader')).toHaveText('Total')
  await expect(total.getByRole('rowheader')).toHaveAttribute('colspan', '2')
  await expect(total).toContainText('22.2')

  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

test('records sorts by name and length with the pointer and the keyboard', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await openDemo(page)
  const table = preview.getByRole('table')
  const bodyHeaders = table.locator('tbody').getByRole('rowheader')
  const trailHeader = table.getByRole('columnheader', { name: /^Trail/ })
  const lengthHeader = table.getByRole('columnheader', { name: /^Length/ })
  // The sort state is in the button's accessible name as well as aria-sort.
  const trail = trailHeader.getByRole('button')
  const length = lengthHeader.getByRole('button')

  await expect(trailHeader).toHaveAttribute('aria-sort', 'ascending')
  await expect(lengthHeader).toHaveAttribute('aria-sort', 'none')
  await expect(trail).toHaveAccessibleName(/^Trail\s*, sorted ascending$/)
  await expect(length).toHaveAccessibleName(/^Length \(km\)\s*, not sorted$/)

  // Pointer: the length header sorts ascending, then descending.
  await length.click()
  await expect(lengthHeader).toHaveAttribute('aria-sort', 'ascending')
  await expect(trailHeader).toHaveAttribute('aria-sort', 'none')
  await expect(length).toHaveAccessibleName(/^Length \(km\)\s*, sorted ascending$/)
  await expect(bodyHeaders).toHaveText(byLength)
  await length.click()
  await expect(lengthHeader).toHaveAttribute('aria-sort', 'descending')
  await expect(bodyHeaders).toHaveText([...byLength].reverse())

  // Keyboard: the trail button is focusable and sorts on Enter, then Space.
  await trail.focus()
  await expect(trail).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(trailHeader).toHaveAttribute('aria-sort', 'ascending')
  await expect(lengthHeader).toHaveAttribute('aria-sort', 'none')
  await expect(bodyHeaders).toHaveText(byName)
  await page.keyboard.press('Space')
  await expect(trailHeader).toHaveAttribute('aria-sort', 'descending')
  await expect(trail).toHaveAccessibleName(/^Trail\s*, sorted descending$/)
  await expect(bodyHeaders).toHaveText([...byName].reverse())
  await expect(trail).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('below 768 px of table', () => {
  test.use({ viewport: { width: 390, height: 1200 } })

  test('records stacks each row with its column labels', async ({ page }) => {
    const preview = await openDemo(page)
    const table = preview.getByRole('table')
    const cedar = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Cedar Loop' }) })
    // Stacked, each cell repeats its column's label (set in caps) before the value.
    await expect(cedar.getByRole('cell').first()).toHaveText(/Region\s*North Ridge/i, { useInnerText: true })
    await expect(cedar.getByRole('cell').nth(1)).toHaveText(/Length \(km\)\s*4\.2/i, { useInnerText: true })
  })
})

test.describe('at 768 px of table and wider', () => {
  test.use({ viewport: { width: 1280, height: 1200 } })

  test('records keeps the grid without repeated labels', async ({ page }) => {
    const preview = await openDemo(page)
    const cedar = preview
      .getByRole('table')
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name: 'Cedar Loop' }) })
    await expect(cedar.getByRole('cell').first()).toHaveText('North Ridge', { useInnerText: true })
  })
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      // Tall enough that the preview is on screen whole.
      test.use({ viewport: { width, height: 1400 }, colorScheme, reducedMotion: 'reduce' })

      test('records matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(route)
        const demo = page.locator('.demo').first()
        // The preview remounts when the demo's code content replaces the loading fallback. With one
        // file there are no tabs; its copy action is disabled until then instead.
        await expect(demo.getByRole('button', { name: 'Copy TableRecords.tsx source' })).toBeEnabled({
          timeout: 30000,
        })
        // The Demo's preview surface, the container the rendered demo sits in, without its
        // code (a CSS Module class, whose local name is stable across builds).
        const preview = demo.locator('[class*="__preview"]').first()
        await page.evaluate(() => document.fonts.ready)

        await expect(preview).toHaveScreenshot(`records-${width}-${colorScheme}.png`)
      })
    })
  }
}

test('records makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
