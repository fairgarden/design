import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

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

test('split sets the versions side by side under their labels', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const head = preview.locator('[aria-hidden="true"]').filter({ hasText: 'Bylaws in force' })
  await expect(head).toBeVisible()
  await expect(head).toContainText('As amended')

  // The earlier version strikes its deletions only; the later underlines its insertions only.
  const quorum = preview.getByText('Section 2. Quorum.')
  await expect(quorum).toHaveCount(2)
  const [left, right] = await Promise.all([quorum.first().boundingBox(), quorum.last().boundingBox()])
  expect(Math.abs(left!.y - right!.y), 'the two versions of a paragraph share a row').toBeLessThan(1)
  expect(left!.x).not.toBe(right!.x)
  await expect(preview.locator('del')).toHaveCount(3)
  await expect(preview.locator('ins')).toHaveCount(4)

  // Section 4 is new: its row's earlier side is an empty cell.
  await expect(preview.getByText('Section 4. Remote participation.')).toHaveCount(1)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('below 768 px of container', () => {
  test.use({ viewport: { width: 390, height: 900 } })

  test('split stacks the versions, each named', async ({ page }) => {
    const preview = await openPreview(page)
    const quorum = preview.getByText('Section 2. Quorum.')
    const [above, below] = await Promise.all([quorum.first().boundingBox(), quorum.last().boundingBox()])
    expect(below!.y).toBeGreaterThan(above!.y + above!.height)
    // The column head gives way to a name over each version.
    await expect(preview.locator('[aria-hidden="true"]').filter({ hasText: 'Bylaws in force' })).toBeHidden()
    await expect(preview.getByText('Bylaws in force', { exact: true }).filter({ visible: true }).first()).toBeVisible()
  })
})
