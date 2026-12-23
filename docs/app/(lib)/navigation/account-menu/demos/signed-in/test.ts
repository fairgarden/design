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

test('signed-in opens the person, their links, the way out and a preference', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const trigger = preview.getByRole('button', { name: 'Account' })
  await expect(trigger).toBeVisible()
  // The avatar's ring is the button's own edge, so the outline morph grows out of it: a 32 px circle at --border-size-1.
  await expect(trigger).toHaveCSS('border-top-width', '1px')
  expect((await trigger.boundingBox())!.width).toBe(32)
  await trigger.click()

  // The panel renders in a portal, outside the preview.
  const panel = page.getByRole('dialog', { name: 'Account' })
  await expect(panel).toBeVisible()
  await expect(panel.getByText('Maya Ortiz')).toBeVisible()
  await expect(panel.getByText('maya.ortiz@example.org')).toBeVisible()
  await expect(panel.getByRole('link', { name: 'Your services' })).toBeVisible()
  await expect(panel.getByRole('link', { name: 'Your account' })).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(panel.getByRole('combobox', { name: 'Language' })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(trigger).toBeFocused()

  // Following a link closes it: a client-side router would leave it open over the next page.
  await trigger.click()
  await panel.getByRole('link', { name: 'Your account' }).click()
  await expect(panel).toBeHidden()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

// The panel is the demo, so the image shows it open: portaled to <body>, it is drawn over the
// frame, positioned against the avatar.
test('signed-in makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    prepare: async ({ page, preview }) => {
      await preview.getByRole('button', { name: 'Account' }).click()
      await expect(page.getByRole('dialog', { name: 'Account' })).toBeVisible()
    },
  })
})
