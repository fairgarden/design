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

test('dates picks a day from the calendar and a range in two picks', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const renewal = preview.getByRole('button', { name: 'Renewal date Mar 10, 2027' })
  await renewal.click()
  const panel = page.getByRole('dialog', { name: 'Renewal date' })
  await expect(panel.getByRole('grid', { name: 'March 2027' })).toBeVisible()
  // The picked day has focus; the arrow moves a day.
  await expect(panel.getByRole('button', { name: 'Wednesday, March 10, 2027' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(panel.getByRole('button', { name: 'Thursday, March 11, 2027' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel).toBeHidden()
  await expect(preview.getByRole('button', { name: 'Renewal date Mar 11, 2027' })).toBeVisible()

  await preview.getByRole('button', { name: /^Event dates/ }).click()
  const range = page.getByRole('dialog', { name: 'Event dates' })
  await range.getByRole('button', { name: 'Wednesday, March 10, 2027' }).click()
  await range.getByRole('button', { name: 'Friday, March 12, 2027' }).click()
  await expect(range).toBeHidden()
  await expect(preview.getByRole('button', { name: /^Event dates Mar 10\s*–\s*12, 2027$/ })).toBeVisible()

  await expect(preview.getByLabel('Start time')).toHaveValue('19:00')
  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('a date and a time print, and an empty field prints an empty frame', async ({ page }) => {
  const preview = await openPreview(page)
  const time = preview.getByLabel('Start time')
  await page.emulateMedia({ media: 'print' })
  await expect(preview.getByText('Mar 10, 2027')).toBeVisible()
  await expect(time).toBeVisible()

  await page.emulateMedia({ media: 'screen' })
  await time.fill('')
  await preview.getByRole('button', { name: /Renewal date/ }).click()
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(preview.getByText('Choose a date')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  // “Choose a date” and the browser's “--:--” are for the screen.
  await expect(preview.getByText('Choose a date')).toBeHidden()
  await expect(time).toBeHidden()
})

test('dates makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
