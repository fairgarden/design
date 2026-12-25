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

async function open(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading fallback. The tabs
  // are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The rendered demo, without its code panel.
  return demo.locator('[class*="_preview"]').first()
}

test('trail marks its stages in words and attributes', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await open(page)
  const lists = preview.getByRole('list')
  await expect(lists).toHaveCount(2)

  // The trail: four milestones; the ongoing terminal past the end is aria-hidden, so not an item.
  const trail = lists.filter({ has: page.getByRole('heading', { level: 3, name: 'The first 40 acres' }) })
  await expect(trail.evaluate((el) => el.tagName)).resolves.toBe('OL')
  const entries = trail.getByRole('listitem')
  await expect(entries).toHaveCount(4)
  const terminal = trail.locator('> li[aria-hidden="true"]')
  await expect(terminal).toHaveCount(1)
  await expect(terminal.evaluate((el) => el.nextElementSibling), 'the terminal closes the list').resolves.toBeNull()
  await expect(entries.getByRole('heading', { level: 3 })).toHaveText([
    'The first 40 acres',
    'The meadow comes back',
    'Headwaters campaign',
    'Trail to the ridge',
  ])
  const entry = (name: string) => entries.filter({ has: page.getByRole('heading', { level: 3, name }) })

  // Dates are machine-readable time elements; "Planned" is said in words.
  await expect(entry('The first 40 acres').locator('time')).toHaveAttribute('datetime', '1987')
  await expect(entry('The meadow comes back').locator('time')).toHaveAttribute('datetime', '2004')
  const today = entry('Headwaters campaign').locator('time').filter({ visible: true })
  await expect(today).toHaveAttribute('datetime', '2026-09-22')
  await expect(today).toHaveText('Today, Sept 22, 2026')
  await expect(entry('Trail to the ridge')).toContainText('2028 · Planned')
  await expect(entry('Trail to the ridge').locator('time')).toHaveCount(0)

  // Only the current entry is the step in progress.
  await expect(trail.locator('[aria-current]')).toHaveCount(1)
  await expect(entry('Headwaters campaign')).toHaveAttribute('aria-current', 'step')
  for (const name of ['The first 40 acres', 'The meadow comes back', 'Trail to the ridge']) {
    await expect(entry(name)).not.toHaveAttribute('aria-current', /.+/)
  }

  // Markers and the spine are decorative SVG: every entry draws some, all inside aria-hidden.
  for (const item of await entries.all()) {
    // `first()`: the marker and spine SVGs vary by position; one drawn is enough here.
    await expect(item.locator('[aria-hidden="true"] svg').first()).toBeAttached()
    const exposed = await item.evaluate(
      (el) => [...el.querySelectorAll('svg')].filter((svg) => !svg.closest('[aria-hidden="true"]')).length,
    )
    expect(exposed, 'no marker or spine SVG is exposed to assistive tech').toBe(0)
  }
  // The caption defines "now" in words, after the list.
  const caption = preview.getByText('● marks today, Sept 22, 2026.', { exact: true })
  await expect(caption).toBeVisible()
  await expect(caption.evaluate((el) => el.closest('p') !== null)).resolves.toBe(true)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('trail title link follows by keyboard and pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await open(page)
  const links = preview.getByRole('link')
  await expect(links).toHaveCount(1)
  const link = preview.getByRole('link', { name: 'The meadow comes back' })
  await expect(link).toHaveAttribute('href', '#trail')
  // The link sits inside the entry's title heading.
  await expect(
    preview.getByRole('heading', { level: 3, name: 'The meadow comes back' }).getByRole('link'),
  ).toHaveCount(1)

  await link.focus()
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#trail$/)

  await page.evaluate(() => history.replaceState(null, '', location.pathname))
  await expect(page).not.toHaveURL(/#trail$/)
  await link.click()
  await expect(page).toHaveURL(/#trail$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('trail date block stacks month, day and weekday', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await open(page)
  const schedule = preview
    .getByRole('list')
    .filter({ has: page.getByRole('heading', { level: 3, name: 'Night walk' }) })
  await expect(schedule).toHaveCount(1)
  const entries = schedule.getByRole('listitem')
  await expect(entries).toHaveCount(2)
  // No stage is set, so nothing is current.
  await expect(schedule.locator('[aria-current]')).toHaveCount(0)

  const expected = [
    { dateTime: '2026-10-03', month: 'Oct', day: '3', weekday: 'Sat', title: 'Night walk', text: 'North kiosk, 7 p.m.' },
    { dateTime: '2026-10-11', month: 'Oct', day: '11', weekday: 'Sun', title: 'Seed swap', text: 'Barn, 10 a.m.' },
  ]
  // In source order, so each title matches its date.
  await expect(entries.getByRole('heading', { level: 3 })).toHaveText(expected.map((item) => item.title))
  for (const item of expected) {
    const entry = entries.filter({ has: page.getByRole('heading', { level: 3, name: item.title }) })
    const time = entry.locator('time')
    await expect(time).toHaveAttribute('datetime', item.dateTime)
    await expect(time.locator('> span')).toHaveText([item.month, item.day, item.weekday])
    await expect(entry).toContainText(item.text)
  }

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('trail entries are as tall as their words, with the spine from marker to marker', async ({ page }) => {
  const preview = await open(page)
  const entries = preview.getByRole('list').first().getByRole('listitem')
  const heights = await entries.evaluateAll((items) =>
    items.map((item) => ({
      entry: item.getBoundingClientRect().height,
      body: item.lastElementChild!.getBoundingClientRect().height,
      spine: item.querySelector('line')!.getBoundingClientRect().height,
    })),
  )
  for (const { entry, body, spine } of heights) {
    // The spine fills what the words leave it, and never holds a short entry open.
    expect(entry).toBeCloseTo(body, 0)
    expect(spine).toBeGreaterThan(entry / 2)
  }
})

test('trail prints the day in place of “Today”', async ({ page }) => {
  const preview = await open(page)
  const trail = preview.getByRole('list').first()
  await expect(trail.getByText('As of Sept 22, 2026')).toBeHidden()
  await page.emulateMedia({ media: 'print' })
  await expect(trail.getByText('As of Sept 22, 2026')).toBeVisible()
  await expect(preview.getByText('● marks Sept 22, 2026.')).toBeVisible()
  await expect(preview.getByText(/today/i).filter({ visible: true })).toHaveCount(0)
})

test('trail makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
