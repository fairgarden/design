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

const label = 'Search the docs'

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
  return demo
}

function collectErrors(page: Page) {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  return pageErrors
}

async function openSearch(page: Page) {
  const demo = await openDemo(page)
  // includeHidden: while the modal is open the page outside it, trigger included, is inert and
  // leaves the accessibility tree, yet the trigger's aria-expanded is still asserted then.
  const trigger = demo.getByRole('button', { name: label, includeHidden: true })
  await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  // No keyboardShortcut in this demo: the header's search owns ⌘K / Ctrl K.
  await expect(trigger).not.toHaveAttribute('aria-keyshortcuts', /.+/)
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: label })
  await expect(dialog).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const input = dialog.getByRole('combobox', { name: label })
  await expect(input).toBeFocused()
  return { demo, trigger, dialog, input }
}

test('basic opens with focus in the input and the default results', async ({ page }) => {
  const pageErrors = collectErrors(page)
  const { dialog, input } = await openSearch(page)

  await expect(input).toHaveAttribute('placeholder', label)
  await expect(input).toHaveValue('')
  await expect(dialog.getByRole('button', { name: 'Close search the docs' })).toBeVisible()

  // Before typing, the list shows the engine's default results: the site's first ten pages.
  const options = dialog.getByRole('option')
  await expect(options.first()).toBeVisible()
  expect(await options.count()).toBeLessThanOrEqual(10)
  // Each row is a link to the result's page.
  await expect(options.first()).toHaveAttribute('href', /^\//)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic shows grouped results, the stats row and the empty status', async ({ page }) => {
  const pageErrors = collectErrors(page)
  const { dialog, input } = await openSearch(page)

  await input.fill('button')
  const options = dialog.getByRole('option')
  await expect(options.first()).toBeVisible()
  await expect(options.filter({ hasText: /button/i }).first()).toBeVisible()
  await expect(dialog.getByText(/^Found \d+ in /)).toBeVisible()

  // A word with no match shows the empty status once the empty delay has passed.
  await input.fill('zzqxvjw')
  await expect(dialog.getByText("No results for 'zzqxvjw'")).toBeVisible()
  await expect(options).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic closes by Escape, the close button and a press outside, returning focus', async ({
  page,
}) => {
  const pageErrors = collectErrors(page)
  const { trigger, dialog } = await openSearch(page)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')

  await trigger.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Close search the docs' }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  await trigger.click()
  await expect(dialog).toBeVisible()
  // A press in the viewport's bottom-left corner, outside the centred panel.
  const box = (await dialog.boundingBox())!
  const viewport = page.viewportSize()!
  expect(box.x).toBeGreaterThan(4)
  await page.mouse.click(4, viewport.height - 4)
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic moves the highlight with the arrow keys and Enter goes to the page', async ({
  page,
}) => {
  const pageErrors = collectErrors(page)
  const { dialog, input } = await openSearch(page)

  await input.fill('button')
  const options = dialog.getByRole('option')
  // nth(1): the second result, the one ArrowDown moves the highlight to.
  await expect(options.nth(1)).toBeVisible()

  // The highlight starts on the first result.
  await expect(options.first()).toHaveAttribute('data-highlighted', '')
  await page.keyboard.press('ArrowDown')
  await expect(options.nth(1)).toHaveAttribute('data-highlighted', '')
  await expect(options.first()).not.toHaveAttribute('data-highlighted', '')
  await expect(input).toBeFocused()

  const href = (await options.nth(1).getAttribute('href'))!
  expect(href).toMatch(/^\//)
  const pathname = href.split(/[?#]/)[0]

  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect.poll(() => new URL(page.url()).pathname).toBe(pathname)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic navigates to a result chosen by pointer', async ({ page }) => {
  const pageErrors = collectErrors(page)
  const { dialog, input } = await openSearch(page)

  await input.fill('button')
  const option = dialog.getByRole('option').first()
  await expect(option).toBeVisible()
  const href = (await option.getAttribute('href'))!
  const pathname = href.split(/[?#]/)[0]

  await option.click()
  await expect(dialog).toBeHidden()
  await expect.poll(() => new URL(page.url()).pathname).toBe(pathname)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic opens from the keyboard and traps focus inside the dialog', async ({ page }) => {
  const pageErrors = collectErrors(page)
  const demo = await openDemo(page)
  const trigger = demo.getByRole('button', { name: label })

  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: label })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('combobox', { name: label })).toBeFocused()

  // Tabbing forward and back never leaves the modal.
  for (const key of ['Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    // Polled: the trap puts the focus back a moment after it reaches the dialog's edge.
    await expect
      .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)), { message: key })
      .toBe(true)
  }

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('basic makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    // The open search sheet is sized to the viewport (24 px from its top and bottom edges).
    docked: '[role="dialog"]',
    prepare: async ({ page, preview }) => {
      await preview.getByRole('button', { name: label }).click()
      const dialog = page.getByRole('dialog', { name: label })
      await expect(dialog).toBeVisible()
      // A query with results: shows the search working, and keeps the unfiltered list from
      // filling the image's height.
      await dialog.getByRole('combobox', { name: label }).fill('button')
      await expect(dialog.getByRole('option').first()).toBeVisible()
    },
  })
})
