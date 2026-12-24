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

test.describe('documents opens a folder by a reveal', () => {
  /** The reveal, slowed so the test can look at it midway. */
  const slow = (page: Page) => page.addStyleTag({ content: ':root { --fgd-duration-disclosure: 1200ms !important }' })

  test('and its keys pass over a folder that is closing', async ({ page }) => {
    const tree = (await openPreview(page)).getByRole('tree', { name: 'Documents' })
    await slow(page)
    const bylaws = tree.getByRole('treeitem', { name: /^Bylaws/ })
    await bylaws.focus()
    await page.keyboard.press('ArrowLeft')
    // Its rows are still on the page, going.
    await expect(tree.locator('[role="group"][data-closed]')).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
    await expect(tree.getByRole('treeitem', { name: /^Policies/ })).toBeFocused()
    await expect(tree.locator('[role="group"][data-closed]')).toHaveCount(1)
    await page.keyboard.press('ArrowUp')
    await expect(bylaws).toBeFocused()
    await expect(tree.locator('[role="group"][data-closed]')).toHaveCount(0)
  })

  test('with the folders open inside it, whole and clipping nothing at the end', async ({ page }) => {
    const tree = (await openPreview(page)).getByRole('tree', { name: 'Documents' })
    const governance = tree.getByRole('treeitem', { name: /^Governance/ })
    const group = governance.locator('> [role="group"]')
    const height = () => group.evaluate((element) => element.getBoundingClientRect().height)
    const whole = await height()
    await governance.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(group).toHaveCount(0)
    await slow(page)
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(200)
    const midway = await height()
    expect(midway).toBeGreaterThan(0)
    expect(midway).toBeLessThan(whole)
    await expect.poll(height).toBe(whole)
    await expect(group).toHaveCSS('overflow-y', 'visible')
    await expect(tree.getByRole('treeitem', { name: /^Bylaws/ })).toHaveAttribute('aria-expanded', 'true')
  })

  test('or at once under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const tree = (await openPreview(page)).getByRole('tree', { name: 'Documents' })
    const bylaws = tree.getByRole('treeitem', { name: /^Bylaws/ })
    await bylaws.focus()
    await page.keyboard.press('ArrowLeft')
    const left = await bylaws.evaluate((row) => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(row.querySelectorAll('[role="group"]').length)))))
    expect(left).toBe(0)
  })
})

test('documents makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
