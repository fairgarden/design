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

test('documents opens and closes folders from the keyboard and picks a document', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const tree = preview.getByRole('tree', { name: 'Documents' })

  // Hover is an ink on the name, never a fill: the row keeps the ground it sits on [D181].
  const bylawsRow = tree.getByRole('treeitem', { name: /^Bylaws/ }).locator('> *').first()
  const rest = await bylawsRow.evaluate((row) => getComputedStyle(row).backgroundColor)
  await bylawsRow.hover()
  await expect(bylawsRow).toHaveCSS('background-color', rest)
  await page.mouse.move(0, 0)

  // The picked node's folders open by default, and it is the tab stop.
  const article = tree.getByRole('treeitem', { name: /^Article IV. Meetings/ })
  await expect(article).toHaveAttribute('aria-selected', 'true')
  await article.focus()
  await page.keyboard.press('ArrowLeft')
  const bylaws = tree.getByRole('treeitem', { name: /^Bylaws/ })
  await expect(bylaws).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(bylaws).toHaveAttribute('aria-expanded', 'false')
  await page.keyboard.press('ArrowDown')
  const policies = tree.getByRole('treeitem', { name: /^Policies/ })
  await expect(policies).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(policies).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(tree.getByRole('treeitem', { name: 'Code of conduct' })).toHaveAttribute('aria-selected', 'true')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('documents makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
