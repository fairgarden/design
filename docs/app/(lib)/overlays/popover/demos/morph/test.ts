import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

const panels = [
  ['Trail Details', 'Ridge Loop'],
  ['Riparian Buffer', 'Riparian buffer'],
  ['Meeting Point', 'Visitor Barn'],
] as const

test('morph opens and closes each trigger by keyboard and pointer', async ({ page }) => {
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

  // The preview alone: the code panel's controls are buttons too.
  await expect(demo.locator('[class*="__preview"]').first().getByRole('button')).toHaveText(
    panels.map(([label]) => label),
  )

  for (const [label, title] of panels) {
    const trigger = demo.getByRole('button', { name: label })
    const panel = page.getByRole('dialog', { name: title })

    // Keyboard: the focus ring grows into the frame; Escape closes and focus returns.
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toBeFocused()

    // Pointer: pressing the trigger again closes it.
    await trigger.click()
    await expect(panel).toBeVisible()
    await trigger.click()
    await expect(panel).toBeHidden()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  }

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test.describe(`with reduced motion ${reducedMotion}`, () => {
    test.use({ reducedMotion })

    test(`morph ${reducedMotion === 'reduce' ? 'opens at once' : 'grows the frame'} on open`, async ({ page }) => {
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

      // The popup carries data-outline-morph only while the morph frame draws its edge, so
      // record whether it ever appears rather than racing a transient state.
      await page.evaluate(() => {
        const w = window as unknown as { __morphed: boolean }
        w.__morphed = false
        new MutationObserver((records) => {
          for (const r of records) {
            const el = r.target as Element
            if (el.hasAttribute?.('data-outline-morph')) w.__morphed = true
          }
        }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-outline-morph'] })
      })

      const trigger = demo.getByRole('button', { name: 'Trail Details' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      const panel = page.getByRole('dialog', { name: 'Ridge Loop' })
      await expect(panel).toBeVisible()
      if (reducedMotion === 'reduce') {
        // Reduced motion: the morph never runs; the panel is simply there.
        await expect(panel).not.toHaveAttribute('data-outline-morph')
        expect(await page.evaluate(() => (window as unknown as { __morphed: boolean }).__morphed)).toBe(false)
      } else {
        await expect
          .poll(() => page.evaluate(() => (window as unknown as { __morphed: boolean }).__morphed))
          .toBe(true)
        // The morph lands and lets go of the popup.
        await expect(panel).not.toHaveAttribute('data-outline-morph')
      }
      await page.keyboard.press('Escape')
      await expect(panel).toBeHidden()
      await expect(trigger).toBeFocused()

      expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
    })
  })
}

test.describe('near the top of the window', () => {
  // Short enough that the stage's foot leaves no room below for the panel.
  test.use({ viewport: { width: 1280, height: 700 } })

  test('morph opens the foot trigger upward and the top trigger downward', async ({ page }) => {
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

    const top = demo.getByRole('button', { name: 'Trail Details' })
    await top.click()
    const ridge = page.getByRole('dialog', { name: 'Ridge Loop' })
    await expect(ridge).toBeVisible()
    await expect(ridge).toHaveAttribute('data-side', 'bottom')
    await page.keyboard.press('Escape')
    await expect(ridge).toBeHidden()

    const foot = demo.getByRole('button', { name: 'Meeting Point' })
    await foot.click()
    const barn = page.getByRole('dialog', { name: 'Visitor Barn' })
    await expect(barn).toBeVisible()
    await expect(barn).toContainText('Meet by the bike racks at 8:30.')
    await expect(barn).toHaveAttribute('data-side', 'top')
    const [panelBox, triggerBox] = [(await barn.boundingBox())!, (await foot.boundingBox())!]
    expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(triggerBox.y)

    // Pressing outside closes it.
    await page.mouse.click(5, 5)
    await expect(barn).toBeHidden()

    expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
  })
})
