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

/**
 * Watches for a popup from before the action that opens it: on each of its
 * first `frames` frames on the page, how many animations run on it and beside
 * it in its portal (its clip, the morph frame, a fade) and its opacity.
 * Sampled in the page frame by frame, so a slow machine cannot miss a morph.
 */
function watchOpening(page: Page, selector: string, frames = 10) {
  return page.evaluate(
    ({ selector, frames }) =>
      new Promise<{ running: number; opacity: string }[]>((resolve) => {
        const samples: { running: number; opacity: string }[] = []
        let waited = 0
        const step = () => {
          const popup = document.querySelector<HTMLElement>(selector)
          if (popup) {
            samples.push({
              running: (popup.parentElement ?? popup)
                .getAnimations({ subtree: true })
                .filter((animation) => animation.playState === 'running').length,
              opacity: getComputedStyle(popup).opacity,
            })
          }
          waited += 1
          if (samples.length >= frames || waited > 600) resolve(samples)
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }),
    { selector, frames },
  )
}

async function openDemo(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

test('rename keeps the page still behind the open dialog', async ({ page }) => {
  // A short window, so the page under the dialog has room to scroll.
  await page.setViewportSize({ width: 1280, height: 500 })
  const demo = await openDemo(page)
  // The wheel scrolls the page while nothing is open (the body is the page's
  // query container, so the page scrolls on <html>, where the lock must hold).
  await page.mouse.move(640, 250)
  await page.mouse.wheel(0, 300)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
  await page.evaluate(() => scrollTo(0, 0))

  await demo.getByRole('button', { name: 'Rename Trail' }).click()
  await expect(page.getByRole('dialog', { name: 'Rename Trail' })).toBeVisible()
  // Over the backdrop, beside the dialog.
  await page.mouse.move(40, 470)
  await page.mouse.wheel(0, 600)
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('rename traps focus in the dialog and returns it to the trigger', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const trigger = demo.getByRole('button', { name: 'Rename Trail' })
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Rename Trail' })
  await expect(dialog).toBeVisible()
  // Focus starts on the first field in the body.
  await expect(dialog.getByRole('textbox')).toBeFocused()

  // Round the dialog's controls both ways, more times than it has them. Past either end, focus
  // lands on a guard beside the dialog that hands it straight back in.
  const focusInDialog = () => dialog.evaluate((element) => element.contains(document.activeElement))
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let press = 1; press <= 8; press += 1) {
      await page.keyboard.press(key)
      await expect.poll(focusInDialog, `focus should stay in the dialog after ${press} × ${key}`).toBe(true)
    }
  }

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('rename renames by keyboard, keeps the draft until it is saved or cancelled, and needs a name', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const trigger = demo.getByRole('button', { name: 'Rename Trail' })
  const dialog = page.getByRole('dialog', { name: 'Rename Trail' })
  await expect(demo.getByText('Current name: Ridge Loop')).toHaveAttribute('aria-live', 'polite')

  // Keyboard open: the dialog is described, and its field starts from the current name.
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveAccessibleDescription(/The new name shows on the map/)
  await expect(dialog.getByText('Trail 12')).toBeVisible()
  const field = dialog.getByRole('textbox', { name: 'Trail Name' })
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('Ridge Loop')

  // Save Name commits the draft, closes and returns focus.
  await field.fill('Ridge Loop North')
  await dialog.getByRole('button', { name: 'Save Name' }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(demo.getByText('Current name: Ridge Loop North')).toBeVisible()

  // Cancel throws the draft away.
  await trigger.click()
  await expect(field).toHaveValue('Ridge Loop North')
  await field.fill('Scrapped')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(demo.getByText('Current name: Ridge Loop North')).toBeVisible()

  // A press outside does nothing, and what was typed is there again after Escape and after the X.
  await trigger.click()
  await field.fill('Ridge Loop South')
  await page.mouse.click(4, 4)
  await expect(dialog).toBeVisible()
  await expect(field).toHaveValue('Ridge Loop South')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(demo.getByText('Current name: Ridge Loop North')).toBeVisible()
  await trigger.click()
  await expect(field).toHaveValue('Ridge Loop South')
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()

  // Without a name it stays open and says what is missing; Enter in the field sends it.
  await trigger.click()
  await field.fill('')
  await page.keyboard.press('Enter')
  await expect(dialog.getByText('Enter a name for the trail.')).toBeVisible()
  await expect(field).toBeFocused()
  await field.fill('Ridge Loop South')
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(demo.getByText('Current name: Ridge Loop South')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('rename deletes through a nested alert that closes both layers', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const trigger = demo.getByRole('button', { name: 'Rename Trail' })
  const dialog = page.getByRole('dialog', { name: 'Rename Trail' })
  await trigger.click()

  const deleteTrail = dialog.getByRole('button', { name: 'Delete Trail' })
  const alert = page.getByRole('alertdialog', { name: 'Delete Ridge Loop?' })

  // Escape in the alert closes only the alert; the dialog stays and gets focus back.
  await deleteTrail.click()
  await expect(alert).toBeVisible()
  await expect(alert).toHaveAccessibleDescription('It leaves the map and the printed guide for everyone.')
  await expect(alert.getByRole('button', { name: 'Keep Trail' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(alert).toBeHidden()
  await expect(dialog).toBeVisible()
  await expect(deleteTrail).toBeFocused()

  // Confirming deletes, closes both, and disables the trigger until Restore.
  await deleteTrail.click()
  await alert.getByRole('button', { name: 'Delete Trail' }).click()
  await expect(alert).toBeHidden()
  await expect(dialog).toBeHidden()
  await expect(demo.getByText('Deleted Ridge Loop.')).toBeVisible()
  await expect(trigger).toBeDisabled()

  await demo.getByRole('button', { name: 'Restore Trail' }).click()
  await expect(trigger).toBeEnabled()
  await expect(demo.getByText('Current name: Ridge Loop')).toBeVisible()
  await expect(demo.getByRole('button', { name: 'Restore Trail' })).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('rename grows its dialog out of the trigger when motion is allowed', async ({ page }) => {
  const demo = await openDemo(page)

  const opening = watchOpening(page, '[role="dialog"]')
  await demo.getByRole('button', { name: 'Rename Trail' }).click()

  // The counterpart of the reduced-motion test: the same watch sees the morph run.
  const samples = await opening
  expect(samples, 'the dialog should have opened').toHaveLength(10)
  expect(samples.some((sample) => sample.running > 0)).toBe(true)
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('rename opens its dialog at once', async ({ page }) => {
    const demo = await openDemo(page)

    const opening = watchOpening(page, '[role="dialog"]')
    await demo.getByRole('button', { name: 'Rename Trail' }).click()

    const samples = await opening
    expect(samples, 'the dialog should have opened').toHaveLength(10)
    expect(samples.filter((sample) => sample.running > 0 || sample.opacity !== '1')).toEqual([])
  })
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme, reducedMotion: 'reduce' })

      test('rename matches its screenshot with the dialog open', { tag: '@screenshot' }, async ({ page }) => {
        const demo = await openDemo(page)
        await demo.getByRole('button', { name: 'Rename Trail' }).click()
        const dialog = page.getByRole('dialog', { name: 'Rename Trail' })
        await expect(dialog.getByRole('textbox')).toBeFocused()
        await page.evaluate(() => document.fonts.ready)

        await expect(dialog).toHaveScreenshot(`rename-open-${width}-${colorScheme}.png`)
      })
    })
  }
}

test('rename makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    prepare: async ({ page, preview }) => {
      await preview.getByRole('button', { name: 'Rename Trail' }).click()
      await expect(page.getByRole('dialog', { name: 'Rename Trail' })).toBeVisible()
    },
  })
})
