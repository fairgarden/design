import path from 'node:path'
import { test, expect, type Locator } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

// A custom property as computed on the element: scale props point `--primary*` / `--secondary*`
// at a Radix scale, and descendants inherit it.
const cssVar = (locator: Locator, name: string) =>
  locator.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop).trim(), name)

async function expectScale(locator: Locator, role: 'primary' | 'secondary', scale: string) {
  const expected = await cssVar(locator, `--${scale}9`)
  expect(expected, `--${scale}9 should be defined`).not.toBe('')
  expect(await cssVar(locator, `--${role}9`), `${role} should be the ${scale} scale`).toBe(expected)
}

test('color sets each field on its primary scale', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // Scope to the preview surface; the code panel also carries text and buttons.
  const preview = demo.locator('[class*="__preview"]').first()

  await expect(preview.getByRole('textbox')).toHaveCount(2)

  // Plum stepper: the root carries the plum primary scale; − and + both enabled at 4 of 0–20.
  const plum = preview.getByRole('textbox', { name: 'Primary Plum' })
  const plumGroup = plum.locator('xpath=ancestor::*[@role="group"][1]')
  await expect(plum).toHaveValue('4')
  await expectScale(plum, 'primary', 'plum')
  await expect(plumGroup.getByText('kg')).toBeVisible()
  const decrease = plumGroup.getByRole('button', { name: 'Decrease' })
  const increase = plumGroup.getByRole('button', { name: 'Increase' })
  await expect(decrease).toBeEnabled()
  await expect(increase).toBeEnabled()

  // The colour does not change behaviour: it still steps.
  await increase.click()
  await expect(plum).toHaveValue('5')
  await plum.focus()
  await page.keyboard.press('ArrowDown')
  await expect(plum).toHaveValue('4')

  // Slate amount: the slate primary scale, a € prefix and no step cells.
  const slate = preview.getByRole('textbox', { name: 'Primary Slate' })
  const slateGroup = slate.locator('xpath=ancestor::*[@role="group"][1]')
  await expect(slate).toHaveValue('25')
  await expectScale(slate, 'primary', 'slate')
  await expect(slateGroup.getByText('€')).toBeVisible()
  await expect(slateGroup.getByRole('button')).toHaveCount(0)

  // At rest neither field is invalid, so no secondary (danger) scale applies.
  await expect(plum).not.toHaveAttribute('aria-invalid', 'true')
  await expect(slate).not.toHaveAttribute('aria-invalid', 'true')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
