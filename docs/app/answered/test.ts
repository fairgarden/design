import { expect, test, type Page } from '@playwright/test'

/*
 * What the server said of a field stands there until the field is changed. It
 * says what was wrong with what was sent then, and never keeps the form from
 * being sent again.
 */

const CLOSED = 'The shed is closed then.'

function openForm(page: Page, name: string) {
  const form = page.getByRole('form', { name, exact: true })
  return {
    form,
    box: (label: string) => form.getByRole('textbox', { name: label }),
    press: () => form.getByRole('button', { name: 'Send' }).click(),
    sent: form.getByTestId('sent').locator('li'),
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/answered')
})

for (const name of ['Visit', 'One Message']) {
  test(`${name}: what was refused is sent again once the field beside it is right`, async ({ page }) => {
    const { form, box, press, sent } = openForm(page, name)
    await press()
    await expect(form.getByText(CLOSED)).toBeVisible()
    await expect(box('Day')).toBeFocused()

    await box('Hour').fill('10')
    await press()
    await expect(form).toHaveAttribute('aria-busy', 'true')
    // The old answer is not about what is on its way.
    await expect(form.getByText(CLOSED)).toBeHidden()
    await expect(form).not.toHaveAttribute('aria-busy', /.*/)
    await expect(sent).toHaveText(['Saturday 15', 'Saturday 10'])
    await expect(form.getByText(CLOSED)).toBeHidden()
    await expect(box('Day')).not.toHaveAttribute('aria-invalid', 'true')
  })

  test(`${name}: the same answer again is shown again, and has focus`, async ({ page }) => {
    const { form, box, press, sent } = openForm(page, name)
    await press()
    await expect(form.getByText(CLOSED)).toBeVisible()
    await press()
    await expect(form.getByText(CLOSED)).toBeHidden()
    await expect(form.getByText(CLOSED)).toBeVisible()
    await expect(sent).toHaveCount(2)
    await expect(box('Day')).toBeFocused()
    await expect(box('Day')).toHaveAttribute('aria-invalid', 'true')
  })
}

test('somebody can try again without changing anything', async ({ page }) => {
  const { form, box, press, sent } = openForm(page, 'Visit')
  await box('Day').fill('Friday')
  await press()
  await expect(form.getByText('Try again.')).toBeVisible()
  await press()
  await expect(sent).toHaveText(['Friday 15', 'Friday 15'])
  await expect(form).not.toHaveAttribute('aria-busy', /.*/)
  await expect(form.getByText('Try again.')).toBeHidden()
})

test('a form that fails its own check keeps the rest of the answer', async ({ page }) => {
  const { form, box, press, sent } = openForm(page, 'Visit')
  await press()
  await expect(form.getByText(CLOSED)).toBeVisible()
  await expect(form.getByText('Earlier, perhaps.')).toBeVisible()

  // Changed: what was said of it goes, and doesn't come back.
  await box('Hour').fill('14')
  await expect(form.getByText('Earlier, perhaps.')).toBeHidden()
  await box('Who').fill('')
  // The old answer never leaves the page, not for a frame: here is the first one after the submit, right before it is drawn.
  await form.evaluate((element, words) => {
    const seen: boolean[] = []
    Object.assign(window, { seen })
    window.addEventListener('submit', () => requestAnimationFrame(() => seen.push(element.textContent!.includes(words))), { once: true })
  }, CLOSED)
  await press()
  await expect(box('Who')).toBeFocused()
  await expect(box('Who')).toHaveAttribute('aria-invalid', 'true')
  await page.waitForTimeout(200)
  await expect(form.getByText(CLOSED)).toBeVisible()
  await expect(form.getByText('Earlier, perhaps.')).toBeHidden()
  await expect(sent).toHaveCount(1)
  expect(await page.evaluate(() => (window as unknown as { seen: boolean[] }).seen)).toEqual([true])

  // Put right, it is sent, with the day as it was.
  await box('Who').fill('Ben')
  await box('Hour').fill('9')
  await press()
  await expect(sent).toHaveText(['Saturday 15', 'Saturday 9'])
  await expect(form.getByText(CLOSED)).toBeHidden()
})

test('what the app knows by itself still stands where it sends nothing', async ({ page }) => {
  const { form, box, press, sent } = openForm(page, 'Own Rule')
  await press()
  await page.waitForTimeout(100)
  await expect(form.getByText('Nobody is here on Mondays.')).toBeVisible()
  await expect(box('Day')).toBeFocused()
  await expect(sent).toHaveCount(0)
  await box('Day').fill('Tuesday')
  await press()
  await expect(sent).toHaveText(['Tuesday'])
})
