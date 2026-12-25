import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

async function openPreview(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

/**
 * The frame of a morph that is running: its first box, for where it starts.
 * Read in the page from before the press, so a slow machine can't miss it.
 */
function watchFrame(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ x: number; y: number; width: number; height: number } | null>((resolve) => {
        let waited = 0
        const look = () => {
          for (const frame of document.querySelectorAll('[data-running]')) {
            // The menu's own frame, closing, is not in a dialog's layer.
            const box = frame.getBoundingClientRect()
            if (box.width > 0 && getComputedStyle(frame.parentElement!).position === 'fixed') return resolve({ x: box.x, y: box.y, width: box.width, height: box.height })
          }
          waited += 1
          if (waited > 240) resolve(null)
          else requestAnimationFrame(look)
        }
        look()
      })
  )
}

async function expectFrom(frame: { x: number; y: number; width: number; height: number } | null, source: Locator) {
  const box = (await source.boundingBox())!
  expect(frame, 'the alert grows').not.toBeNull()
  // Its first frame is near the source, by far smaller than the 480 px panel.
  expect(Math.abs(frame!.x + frame!.width / 2 - (box.x + box.width / 2))).toBeLessThan(200)
  expect(frame!.width).toBeLessThan(400)
}

test('an alert grows out of the submit button that asked, and gives focus back to it', async ({ page }) => {
  const preview = await openPreview(page)
  const submit = preview.locator('button', { hasText: 'Send Report' })
  const frame = watchFrame(page)
  await submit.click()
  const alert = page.getByRole('alertdialog', { name: 'Send the survey report?' })
  await expect(alert).toBeVisible()
  await expectFrom(await frame, submit)
  await expect(alert.getByRole('button', { name: 'Keep Draft' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(alert).toBeHidden()
  await expect(submit).toBeFocused()

  await submit.click()
  await alert.getByRole('button', { name: 'Send Report' }).click()
  await expect(alert).toBeHidden()
  await expect(submit).toBeFocused()
  await expect(preview.getByRole('status')).toHaveText('Sent the report.')
})

for (const way of ['pointer', 'keyboard'] as const) {
  test(`an alert from a menu item grows out of the menu’s button, by ${way}`, async ({ page }) => {
    const preview = await openPreview(page)
    const more = preview.locator('button', { hasText: 'Report Actions' })
    if (way === 'pointer') await more.click()
    else {
      await more.focus()
      await page.keyboard.press('Enter')
    }
    const item = page.getByRole('menuitem', { name: 'Delete report…' })
    await expect(item).toBeVisible()
    await page.waitForTimeout(500)
    const frame = watchFrame(page)
    if (way === 'pointer') await item.click()
    else {
      await page.keyboard.press('End')
      await page.keyboard.press('Enter')
    }
    const alert = page.getByRole('alertdialog', { name: 'Delete the survey report?' })
    await expect(alert).toBeVisible()
    await expectFrom(await frame, more)
    await expect(alert.getByRole('button', { name: 'Keep Report' })).toBeFocused()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await expect(alert).toBeHidden()
    await expect(more).toBeFocused()
  })
}

test('it opens at once under reduced motion, and focus still goes back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const preview = await openPreview(page)
  const submit = preview.locator('button', { hasText: 'Send Report' })
  await submit.click()
  const alert = page.getByRole('alertdialog', { name: 'Send the survey report?' })
  await expect(alert).toBeVisible()
  await expect(page.locator('[data-running]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(alert).toBeHidden()
  await expect(submit).toBeFocused()
})
