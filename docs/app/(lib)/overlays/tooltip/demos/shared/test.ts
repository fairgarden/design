import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

const open = (page: Page) => page.locator('[data-ground="white"][data-open]')

test('one tooltip serves every trigger, with the words of the one it is at', async ({ page }) => {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  const [water, gate] = [demo.getByRole('button', { name: /Water before 10/ }), demo.getByRole('button', { name: /Close the gate/ })]

  await water.focus()
  await expect(open(page)).toHaveText('Comment on “Water before 10 or after 6.”')
  const first = await open(page).boundingBox()

  await page.keyboard.press('Tab')
  await expect(gate).toBeFocused()
  // The same one, and never two, now at the next.
  await expect(open(page)).toHaveText('Comment on “Close the gate behind you.”')
  await expect(open(page)).toHaveCount(1)
  await expect(async () => expect((await open(page).boundingBox())!.y).toBeGreaterThan(first!.y + 10)).toPass()

  await page.keyboard.press('Escape')
  await expect(open(page)).toHaveCount(0)
  // It names the button; the button still does what it says.
  await page.keyboard.press('Enter')
  await expect(demo.getByRole('status').first()).toHaveText('A comment on “Close the gate behind you.”')
})
