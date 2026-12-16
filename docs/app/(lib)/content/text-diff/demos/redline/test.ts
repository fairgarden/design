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

/** The demo's preview surface, once its code has loaded. */
async function openPreview(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The Demo's preview surface, without its code (a stable CSS Module local name).
  return demo.locator('[class*="_preview"]').first()
}

test('redline strikes deletions and double-underlines insertions, each named for a screen reader', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  // Three words or phrases deleted; three inserted, and Section 4 added whole.
  const deleted = preview.locator('del')
  const inserted = preview.locator('ins')
  await expect(deleted).toHaveCount(3)
  await expect(inserted).toHaveCount(4)
  await expect(deleted.first()).toHaveText('Deleted: monthly')
  await expect(inserted.first()).toHaveText('Inserted: at least quarterly,')
  await expect(inserted.last()).toContainText('Section 4. Remote participation.')

  // The word is read out, never shown.
  await expect(deleted.first().getByText('Deleted:')).toHaveCSS('position', 'absolute')

  // A change is a line on its words, never a fill.
  await expect(deleted.first()).toHaveCSS('text-decoration-line', 'line-through')
  await expect(inserted.first()).toHaveCSS('text-decoration-line', 'underline')
  await expect(inserted.first()).toHaveCSS('text-decoration-style', 'double')
  await expect(inserted.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

  // Unchanged paragraphs read as they are.
  await expect(preview.getByText('Section 2. Quorum.')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('redline makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
