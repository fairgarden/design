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
  // Its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

test('without an avatar the words have the width of the thread', async ({ page }) => {
  const preview = await openPreview(page)
  const thread = preview.getByRole('list', { name: 'Comments on Section 4' })
  const [list, words] = await Promise.all([thread.boundingBox(), thread.getByText('Does Section 4').boundingBox()])
  expect(words!.x).toBeCloseTo(list!.x, 0)
  expect(words!.width).toBeCloseTo(list!.width, 0)
})

test('a form of one button among the actions is as wide as its button', async ({ page }) => {
  const preview = await openPreview(page)
  const settle = preview.getByRole('button', { name: 'Settle' })
  const [button, reply] = await Promise.all([settle.boundingBox(), preview.getByRole('button', { name: 'Reply' }).boundingBox()])
  const form = await settle.locator('xpath=ancestor::form').boundingBox()
  // Its words on one line, inside its own edge.
  expect(button!.width).toBeGreaterThan(60)
  expect(form!.width).toBeCloseTo(button!.width, 0)
  // Beside the other action, not under it.
  expect(button!.y).toBeCloseTo(reply!.y, 0)
  expect(button!.x).toBeGreaterThanOrEqual(reply!.x + reply!.width)

  await settle.click()
  await expect(preview.getByRole('button', { name: 'Open Again' })).toBeFocused()
})

test('a reply somebody has begun is there when its form is again', async ({ page }) => {
  const preview = await openPreview(page)
  const thread = preview.getByRole('list', { name: 'Comments on Section 4' })
  const answer = preview.getByRole('button', { name: 'Reply', exact: true })
  const box = preview.getByRole('textbox', { name: 'Your reply' })
  await answer.click()
  await box.fill('Then I am for it.')
  await answer.click()
  await expect(box).toHaveCount(0)
  await answer.click()
  await expect(box).toHaveValue('Then I am for it.')
  // Ready to be sent as it is, though nobody has typed since.
  await expect(preview.getByRole('button', { name: 'Post Reply' })).toBeEnabled()

  // Posted, it is not begun any more.
  await preview.getByRole('button', { name: 'Post Reply' }).click()
  await expect(thread.getByText('Then I am for it.')).toBeVisible()
  await expect(box).toHaveValue('')
  await answer.click()
  await answer.click()
  await expect(box).toHaveValue('')
  // Under the comment it answers, after its replies.
  const last = await thread.getByText('Then I am for it.').boundingBox()
  expect((await box.boundingBox())!.y).toBeGreaterThan(last!.y)
})
