import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The page's route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

// A contents entry, not the heading's own anchor, which links to the same place.
const contentsLink = (page: Page, id: string) => page.locator(`a[href="#${id}"]:not(:is(h2, h3) > a)`).first()

test.describe('the table of contents bar below 1440px', () => {
  // Short enough that the panel scrolls, so centring means something.
  test.use({ viewport: { width: 1280, height: 700 } })

  test('names the section in view and opens its panel centred on it', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))

    await page.goto(route)
    const bar = page.getByRole('button', { name: /^On this page/ })
    await expect(bar).toContainText('The frame')

    // Halfway down the list, so the panel can centre it from either end.
    await page.locator('#the-table-of-contents').evaluate((heading) => heading.scrollIntoView({ block: 'start' }))
    await expect(bar).toContainText('The table of contents')

    await bar.click()
    const panel = page.getByRole('dialog', { name: 'On this page' })
    await expect(panel).toBeVisible()
    const current = panel.getByRole('link', { name: 'The table of contents' })
    await expect(current).toHaveAttribute('aria-current', 'location')
    await expect(current).toBeFocused()

    const offset = await current.evaluate((link) => {
      let scroller = link.parentElement
      while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement
      if (scroller == null) throw new Error('the panel should scroll')
      const box = scroller.getBoundingClientRect()
      const target = link.getBoundingClientRect()
      return target.top + target.height / 2 - (box.top + box.height / 2)
    })
    // One pixel of slack for subpixel rounding of the scroll position.
    expect(Math.abs(offset), 'the current section should sit in the middle of the panel').toBeLessThanOrEqual(1)

    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(bar).toBeFocused()

    expect(pageErrors, 'the page should run without uncaught errors').toEqual([])
  })
  test('opens by keyboard and jumps to a section by pointer, clear of the bar', async ({ page }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', (error) => pageErrors.push(error))

    await page.goto(route)
    const bar = page.getByRole('button', { name: /^On this page/ })
    await expect(bar).toContainText('The frame')
    // Below 1440px the contents are the bar alone: no column beside the page.
    await expect(contentsLink(page, 'thresholds')).toBeHidden()

    await bar.focus()
    await page.keyboard.press('Enter')
    const panel = page.getByRole('dialog', { name: 'On this page' })
    await expect(panel).toBeVisible()

    await panel.getByRole('link', { name: 'The drawer' }).click()
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(/#the-drawer$/)
    await expect(bar).toContainText('The drawer')

    // The heading's scroll-margin lands it below the sticky bar, not under it.
    const heading = page.locator('#the-drawer')
    await expect(heading).toBeInViewport()
    const barBottom = (await bar.boundingBox())!.y + (await bar.boundingBox())!.height
    expect((await heading.boundingBox())!.y).toBeGreaterThanOrEqual(barBottom)

    expect(pageErrors, 'the page should run without uncaught errors').toEqual([])
  })
})

test.describe('the contents column from 1440px', () => {
  test.use({ viewport: { width: 1600, height: 900 } })

  test('replaces the bar and marks the section in view', async ({ page }) => {
    await page.goto(route)
    await expect(page.getByRole('button', { name: /^On this page/ })).toBeHidden()

    const link = contentsLink(page, 'thresholds')
    await expect(link).toHaveText('Thresholds')
    await expect(link).toBeVisible()
    await page.locator('#thresholds').evaluate((heading) => heading.scrollIntoView({ block: 'start' }))
    await expect(link).toHaveAttribute('aria-current', 'location')

    await contentsLink(page, 'the-drawer').click()
    await expect(page).toHaveURL(/#the-drawer$/)
    await expect(page.locator('#the-drawer')).toBeInViewport()
  })
})

test('a page without contents draws neither the bar nor the column', async ({ page }) => {
  await page.goto('/data/table')
  await expect(page.getByRole('heading', { level: 1, name: 'Table' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^On this page/ })).toHaveCount(0)
})
