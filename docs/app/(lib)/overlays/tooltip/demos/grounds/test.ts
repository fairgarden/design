import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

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
  return demo
}

/**
 * An open tooltip popup: it renders in a portal outside the demo, writes the
 * overlay scope (`white`) and carries Base UI's `data-open` while showing.
 */
function popup(page: Page, text: string) {
  return page.locator('[data-ground="white"][data-open]').filter({ hasText: text })
}

test('grounds names a Button on paper and on forest, each in an overlay-scope popup', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)

  // Each ground is named by its preset caption.
  const paper = demo.getByText('paper', { exact: true }).locator('xpath=..')
  const forest = demo.getByText('forest', { exact: true }).locator('xpath=..')

  // The paper face follows the page mode; the forest field is always dark.
  await expect(paper).toHaveAttribute('data-ground', 'paper')
  await expect(paper).toHaveAttribute('data-scheme', 'page')
  await expect(paper).not.toHaveAttribute('data-theme')
  await expect(forest).toHaveAttribute('data-ground', 'forest')
  await expect(forest).toHaveAttribute('data-scheme', 'dark')
  await expect(forest).toHaveAttribute('data-theme', 'dark')

  const label = 'Copy Link'
  const onPaper = paper.getByRole('button', { name: label, exact: true })
  const onForest = forest.getByRole('button', { name: label, exact: true })

  // Keyboard: focus the first and tab to the second.
  await onPaper.focus()
  await expect(popup(page, label)).toBeVisible()
  await page.keyboard.press('Tab')

  // From the dark forest field, the popup is still the overlay scope: it never
  // inherits the trigger's ground, scheme or scales.
  await expect(onForest).toBeFocused()
  const forestPopup = popup(page, label)
  await expect(forestPopup).toHaveCount(1)
  await expect(forestPopup).toHaveAttribute('data-scheme', 'page')
  await expect(forestPopup).not.toHaveAttribute('data-theme')
  await expect(forestPopup).toHaveClass(/primaryOlive/)
  await expect(demo.locator('[data-ground="white"][data-open]')).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(forestPopup).toBeHidden()
  await expect(onForest).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('grounds opens the forest tooltip on hover and closes on leave', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const forest = demo.getByText('forest', { exact: true }).locator('xpath=..')

  await forest.getByRole('button', { name: 'Copy Link', exact: true }).hover()
  const label = popup(page, 'Copy Link')
  await expect(label).toBeVisible()
  await expect(label).not.toHaveAttribute('data-theme')
  await page.mouse.move(0, 0)
  await expect(label).toBeHidden()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
