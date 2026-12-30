import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'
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

/** What a form around the field would post. The demo has none, so it is asked in one of its own. */
const renewalSent = (preview: Locator) =>
  preview.locator('input[name="renewal"]').evaluate((input: HTMLInputElement) => {
    const form = document.body.appendChild(Object.assign(document.createElement('form'), { id: 'asking' }))
    input.setAttribute('form', form.id)
    const sent = new FormData(form).get('renewal')
    input.removeAttribute('form')
    form.remove()
    return sent
  })

test('dates picks a day from the calendar and a range in two picks', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  const renewal = preview.getByRole('textbox', { name: 'Renewal date' })
  await expect(renewal).toHaveValue('Mar 10, 2027')
  await preview.getByRole('button', { name: 'Choose a date' }).first().click()
  const panel = page.getByRole('dialog', { name: 'Renewal date' })
  await expect(panel.getByRole('grid', { name: 'March 2027' })).toBeVisible()
  // The picked day has focus; the arrow moves a day.
  await expect(panel.getByRole('button', { name: 'Wednesday, March 10, 2027' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(panel.getByRole('button', { name: 'Thursday, March 11, 2027' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(panel).toBeHidden()
  await expect(renewal).toHaveValue('Mar 11, 2027')
  expect(await renewalSent(preview)).toBe('2027-03-11')

  await preview.getByRole('button', { name: /^Event Dates/ }).click()
  const range = page.getByRole('dialog', { name: 'Event dates' })
  await range.getByRole('button', { name: 'Wednesday, March 10, 2027' }).click()
  await range.getByRole('button', { name: 'Friday, March 12, 2027' }).click()
  await expect(range).toBeHidden()
  await expect(preview.getByRole('button', { name: /^Event Dates Mar 10\s*–\s*12, 2027$/ })).toBeVisible()

  await expect(preview.getByLabel('Start time')).toHaveValue('19:00')
  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('a date typed is written out as it was understood, and one that is none stays, marked', async ({ page }) => {
  const preview = await openPreview(page)
  const renewal = preview.getByRole('textbox', { name: 'Renewal date' })
  await renewal.fill('4/3/27')
  expect(await renewalSent(preview)).toBe('2027-04-03')
  await renewal.blur()
  await expect(renewal).toHaveValue('Apr 3, 2027')

  // Before the first day there is: refused where it stands, and said, but not while it is typed.
  const wrong = preview.getByText('Enter a date in 2027 or later')
  await renewal.fill('4/3/25')
  await expect(wrong).toBeHidden()
  await renewal.blur()
  await expect(wrong).toBeVisible()
  await expect(renewal).toHaveValue('4/3/25')
  await expect(renewal).toHaveAttribute('aria-invalid', 'true')
  expect(await renewalSent(preview)).toBe('')
  await renewal.fill('April 3')
  await renewal.blur()
  await expect(wrong).toBeHidden()
  await expect(renewal).toHaveValue('Apr 3, 2027')

  // The calendar opens where the date is, and a day picked puts what was wrong right.
  await renewal.fill('April 33')
  await preview.getByRole('button', { name: 'Choose a date' }).first().click()
  const panel = page.getByRole('dialog', { name: 'Renewal date' })
  // With no date to open at, the nearest month to today that has a day to pick.
  await expect(panel.getByRole('grid', { name: /2027$/ })).toBeVisible()
  await panel.getByRole('button', { name: / 10, 2027$/ }).click()
  await expect(wrong).toBeHidden()
  expect(await renewalSent(preview)).toMatch(/^2027-\d\d-10$/)
})

test('a date and a time print, and an empty field prints an empty frame', async ({ page }) => {
  const preview = await openPreview(page)
  const time = preview.getByLabel('Start time')
  await page.emulateMedia({ media: 'print' })
  await expect(preview.getByRole('textbox', { name: 'Renewal date' })).toHaveValue('Mar 10, 2027')
  await expect(preview.getByRole('textbox', { name: 'Renewal date' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Choose a date' })).toHaveCount(0)
  await expect(time).toBeVisible()

  await page.emulateMedia({ media: 'screen' })
  await time.fill('')
  await preview.getByRole('button', { name: 'Choose a date' }).first().click()
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(preview.getByRole('textbox', { name: 'Renewal date' })).toHaveValue('')
  await page.emulateMedia({ media: 'print' })
  // The browser's “--:--” is for the screen.
  await expect(time).toBeHidden()
})

test('dates makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
