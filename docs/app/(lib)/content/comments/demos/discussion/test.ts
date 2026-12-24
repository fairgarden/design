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

test('a discussion nests replies and posts a new comment', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)
  const thread = preview.getByRole('list', { name: 'Comments' })

  await expect(thread.getByText('Does Section 4 let a director vote from home?')).toBeVisible()
  await expect(thread.getByRole('list').getByText(/by video or telephone/)).toBeVisible()

  const box = preview.getByRole('textbox', { name: 'Add a comment' })
  await box.fill('I support it.')
  await preview.getByRole('button', { name: 'Post Comment' }).click()
  await expect(thread.getByText('I support it.')).toBeVisible()
  await expect(box).toHaveValue('')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('an answer to a reply stands at the reply’s level', async ({ page }) => {
  const preview = await openPreview(page)
  const reply = preview.getByRole('listitem').filter({ hasText: 'by video or telephone' }).last()
  const answer = preview.getByRole('listitem').filter({ hasText: 'no objection' }).last()
  const [first, second] = [(await reply.boundingBox())!, (await answer.boundingBox())!]
  expect(second.x).toBeCloseTo(first.x, 0)
  expect(second.width).toBeCloseTo(first.width, 0)
  // It is still said to be an answer to that one.
  await expect(reply.getByRole('listitem')).toContainText('no objection')
})

test('posting from the keyboard keeps focus on the button that posted', async ({ page }) => {
  const preview = await openPreview(page)
  const box = preview.getByRole('textbox', { name: 'Add a comment' })
  await box.fill('I support it.')
  const post = preview.getByRole('button', { name: 'Post Comment' })
  await post.focus()
  await page.keyboard.press('Enter')
  await expect(box).toHaveValue('')
  // The empty box disables it, which must not send the keyboard to the top of the page.
  await expect(post).toBeDisabled()
  await expect(post).toBeFocused()
})

test('discussion makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
