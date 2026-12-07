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

/** Opens the demo and waits until it has finished loading; returns the preview. */
async function open(page: Page, hash = '') {
  await page.goto(route + hash)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The code's tabs are disabled until then, so wait for them before interacting.
  const files = demo.getByRole('tablist', { name: 'Files' })
  await expect(files).toBeVisible({ timeout: 30000 })
  await expect(files.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]')).toHaveCount(0, {
    timeout: 30000,
  })
  await expect(demo.getByRole('button', { name: /^(Copy .* source|Copy code|More actions)$/ }).first()).toBeEnabled({
    timeout: 30000,
  })
  return demo.locator('[class*="__preview"]').first()
}

test('agenda selects and focuses an attachment from a cover link', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  const tablist = demo.getByRole('tablist', { name: 'Attachments' })
  const tabs = tablist.getByRole('tab')
  await expect(tabs).toHaveText(["Treasurer's report", 'Plot waitlist', 'Tool shed quote', 'Spring planting plan'])
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true')
  await expect(tablist.getByRole('tab', { name: 'Tool shed quote' })).toHaveAttribute(
    'href',
    '#committee-meeting:tool-shed-quote',
  )
  await expect(demo.getByRole('heading', { name: 'Garden committee, March meeting' })).toBeVisible()

  // A plain click on a cover link selects that tab and moves focus to it, leaving the hash alone.
  await demo.getByRole('link', { name: 'Tool shed quote' }).click()
  const quote = tablist.getByRole('tab', { name: 'Tool shed quote' })
  await expect(quote).toHaveAttribute('aria-selected', 'true')
  await expect(quote).toBeFocused()
  await expect(demo.getByRole('heading', { name: 'Tool shed quote' })).toBeVisible()
  await expect(demo.getByText(/cedar lean-to/)).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')

  // A modifier click on a cover link opens the link elsewhere and leaves the selection alone.
  const popup = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null)
  await demo.getByRole('link', { name: 'Plot waitlist' }).click({ modifiers: ['Shift'] })
  await (await popup)?.close()
  await expect(quote).toHaveAttribute('aria-selected', 'true')
  await expect(tablist.getByRole('tab', { name: 'Plot waitlist' })).toHaveAttribute('aria-selected', 'false')
  await quote.focus()

  // From the focused tab, the arrows move focus and Enter chooses.
  await page.keyboard.press('ArrowRight')
  const plan = tablist.getByRole('tab', { name: 'Spring planting plan' })
  await expect(plan).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(plan).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByRole('heading', { name: 'Spring planting plan' })).toBeVisible()
  await expect(demo.getByRole('tabpanel')).toHaveAccessibleName('Spring planting plan')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('agenda tabs are links: a plain click or Enter selects without writing the hash', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)
  const tablist = demo.getByRole('tablist', { name: 'Attachments' })

  // Pointer: the tab link selects its document; the page keeps its hash and scroll.
  const waitlist = tablist.getByRole('tab', { name: 'Plot waitlist' })
  const scrollY = await page.evaluate(() => window.scrollY)
  await waitlist.click()
  await expect(waitlist).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByRole('heading', { name: 'Plot waitlist' })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')
  expect(await page.evaluate(() => window.scrollY)).toBe(scrollY)

  // Keyboard: arrows move focus only (manual activation); Enter on the link selects, still no hash.
  await page.keyboard.press('ArrowLeft')
  const report = tablist.getByRole('tab', { name: "Treasurer's report" })
  await expect(report).toBeFocused()
  await expect(report).toHaveAttribute('aria-selected', 'false')
  await expect(demo.getByRole('heading', { name: 'Plot waitlist' })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(report).toHaveAttribute('aria-selected', 'true')
  await expect(demo.getByText(/\$1,240 after the seed sale/)).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')

  // A modifier Enter opens the link instead and leaves the selection alone.
  await page.keyboard.press('End')
  const plan = tablist.getByRole('tab', { name: 'Spring planting plan' })
  await expect(plan).toBeFocused()
  const popup = page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null)
  await page.keyboard.press('Shift+Enter')
  await (await popup)?.close()
  await expect(report).toHaveAttribute('aria-selected', 'true')
  await expect(plan).toHaveAttribute('aria-selected', 'false')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('agenda switches its cover to the minutes, whose links select attachments too', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page)

  const cover = demo.getByRole('group', { name: 'Cover document' })
  const agenda = cover.getByRole('button', { name: 'Agenda' })
  const minutes = cover.getByRole('button', { name: 'Minutes' })
  await expect(agenda).toHaveAttribute('aria-pressed', 'true')
  await expect(minutes).toHaveAttribute('aria-pressed', 'false')

  await minutes.click()
  await expect(minutes).toHaveAttribute('aria-pressed', 'true')
  await expect(agenda).toHaveAttribute('aria-pressed', 'false')
  await expect(demo.getByRole('heading', { name: 'Garden committee, March minutes' })).toBeVisible()

  await demo.getByRole('link', { name: 'waitlist', exact: true }).click()
  const waitlist = demo.getByRole('tablist', { name: 'Attachments' }).getByRole('tab', { name: 'Plot waitlist' })
  await expect(waitlist).toHaveAttribute('aria-selected', 'true')
  await expect(waitlist).toBeFocused()
  await expect(demo.getByText(/Four households wait for a plot/)).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('agenda selects the attachment named by the hash on load', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await open(page, '#committee-meeting:spring-planting-plan')

  const tablist = demo.getByRole('tablist', { name: 'Attachments' })
  await expect(tablist.getByRole('tab', { name: 'Spring planting plan' })).toHaveAttribute('aria-selected', 'true')
  await expect(tablist.getByRole('tab', { name: "Treasurer's report" })).toHaveAttribute('aria-selected', 'false')
  await expect(demo.getByRole('heading', { name: 'Spring planting plan' })).toBeVisible()
  await expect(demo.getByText(/pollinator border along the fence/)).toBeVisible()

  // A later hash change selects its document too.
  await page.evaluate(() => {
    window.location.hash = '#committee-meeting:plot-waitlist'
  })
  await expect(tablist.getByRole('tab', { name: 'Plot waitlist' })).toHaveAttribute('aria-selected', 'true')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('agenda makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
