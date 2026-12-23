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

test('inbox counts the unread beside the bell and clears them', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const trigger = preview.getByRole('button', { name: /^Notifications\s+2 unread$/ })
  await expect(trigger).toBeVisible()
  await expect(trigger.locator('[aria-hidden="true"]', { hasText: '2' })).toBeVisible()
  await trigger.click()

  const panel = page.getByRole('dialog', { name: 'Notifications' })
  await expect(panel).toBeVisible()
  // Unread rows say so before their title; the read one doesn't.
  await expect(panel.getByRole('link', { name: 'Unread: Maya Ortiz applied for membership' })).toBeVisible()
  await expect(panel.getByRole('link', { name: 'Your dues for spring are paid' })).toBeVisible()
  await expect(panel.getByText('12 minutes ago')).toBeVisible()

  await panel.getByRole('button', { name: 'Mark All as Read' }).click()
  await expect(panel.getByRole('link', { name: /^Unread:/ })).toHaveCount(0)
  await expect(preview.getByRole('button', { name: 'Notifications' })).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('inbox closes when a notification is followed', async ({ page }) => {
  const preview = await openPreview(page)
  await preview.getByRole('button', { name: /^Notifications/ }).click()
  const panel = page.getByRole('dialog', { name: 'Notifications' })
  const paid = panel.getByRole('link', { name: 'Your dues for spring are paid' })

  // To a new tab, the page and its panel stay as they are.
  await paid.click({ modifiers: ['ControlOrMeta'] })
  await expect(panel).toBeVisible()

  await paid.click()
  await expect(panel).toBeHidden()
  await expect(page).toHaveURL(/#c$/)
})

// The list is the demo, so the image shows it open: portaled to <body>, it is drawn over the
// frame, positioned against the bell.
test('inbox makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    prepare: async ({ page, preview }) => {
      await preview.getByRole('button', { name: /^Notifications/ }).click()
      await expect(page.getByRole('dialog', { name: 'Notifications' })).toBeVisible()
    },
  })
})
