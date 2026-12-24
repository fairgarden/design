import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('a composer with an action posts', async ({ page }) => {
    await page.goto(route)
    const preview = page.locator('.demo').first()
    const box = preview.getByRole('textbox', { name: 'Add a comment' })
    const post = preview.getByRole('button', { name: 'Post Comment' })
    await expect(post).toBeEnabled()

    // The browser itself does not send it empty.
    await post.click()
    expect(await box.evaluate((element) => (element as HTMLTextAreaElement).validity.valueMissing)).toBe(true)

    await box.fill('I will be there at nine.')
    await post.click()
    await expect(preview.getByRole('list', { name: 'Comments' }).getByText('I will be there at nine.')).toBeVisible()
    await expect(box).toHaveValue('')
  })

  test('what the server says was wrong is under the box', async ({ page }) => {
    await page.goto(route)
    const preview = page.locator('.demo').first()
    const box = preview.getByRole('textbox', { name: 'Add a comment' })
    // A blank gets by the browser, and not by the server.
    await box.fill('   ')
    await preview.getByRole('button', { name: 'Post Comment' }).click()
    await expect(preview.getByText('Write your comment first.')).toBeVisible()
  })
})

test('a composer with an action posts in the page, and keeps what is typed meanwhile', async ({ page }) => {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  const box = demo.getByRole('textbox', { name: 'Add a comment' })
  const post = demo.getByRole('button', { name: 'Post Comment' })
  await expect(post).toBeEnabled()

  // The answer waits until the next words are typed.
  let answer = () => {}
  const typed = new Promise<void>((resolve) => (answer = resolve))
  await page.route('**/*', async (request) => {
    if (request.request().method() === 'POST') await typed
    await request.continue()
  })
  await box.fill('First.')
  await post.click()
  await expect(demo.getByRole('button', { name: 'Posting…' })).toHaveAttribute('aria-busy', 'true')
  await box.fill('And second.')
  answer()
  await expect(demo.getByRole('list', { name: 'Comments' }).getByText('First.')).toBeVisible()
  await expect(post).toBeVisible()
  await expect(box).toHaveValue('And second.')

  // Left as it was sent, the box is empty for the next.
  await post.click()
  await expect(demo.getByRole('list', { name: 'Comments' }).getByText('And second.')).toBeVisible()
  await expect(box).toHaveValue('')
})
