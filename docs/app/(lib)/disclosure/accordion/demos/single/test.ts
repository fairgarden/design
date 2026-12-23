import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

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

/** The open rows' titles. */
const openRows = (demo: Locator) => demo.locator('h3 button[aria-expanded="true"]')

const join = (demo: Locator) => demo.getByRole('button', { name: 'Join the Garden' })

test('only the row of the first failing field opens, drawn controls included', async ({ page }) => {
  const demo = await openDemo(page)

  // Two rows fail: a checkbox's and a radio group's.
  await join(demo).click()
  await expect(openRows(demo)).toHaveText(['Garden rules'])
  const rules = demo.getByRole('checkbox', { name: 'I have read the garden’s rules' })
  await expect(rules).toBeFocused()

  await rules.press('Space')
  await join(demo).click()
  await expect(openRows(demo)).toHaveText(['Plot'])
  await expect(demo.getByRole('radio', { name: 'In full sun' })).toBeFocused()
})

test("a server's errors open the first row, and a link of the summary opens its own", async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  await join(demo).click()
  await demo.getByRole('checkbox', { name: 'I have read the garden’s rules' }).press('Space')
  await demo.getByRole('button', { name: 'Plot' }).click()
  await demo.getByRole('radio', { name: 'In the shade' }).click()
  await join(demo).click()

  // The summary takes focus; behind it, the first failing row is open.
  await expect(demo.getByRole('alert')).toBeFocused()
  await expect(openRows(demo)).toHaveText(['Email'])

  await demo.getByRole('link', { name: 'Enter a phone number.' }).click()
  await expect(openRows(demo)).toHaveText(['Phone'])
  await expect(demo.getByRole('textbox', { name: 'Phone Number' })).toBeFocused()
  await demo.getByRole('link', { name: 'Enter an email address.' }).click()
  await expect(openRows(demo)).toHaveText(['Email'])
  await expect(demo.getByRole('textbox', { name: 'Email Address' })).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test("the browser's own check opens the first failing row alone", async ({ page }) => {
  const demo = await openDemo(page)
  await demo.locator('form').evaluate((form: HTMLFormElement) => {
    form.noValidate = false
  })
  await join(demo).click()
  await expect(openRows(demo)).toHaveText(['Garden rules'])
  await expect(demo.getByRole('checkbox', { name: 'I have read the garden’s rules' })).toBeFocused()
})

test('a check made while React is at work opens the row without a complaint', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const demo = await openDemo(page)
  await join(demo).click()
  await demo.getByRole('checkbox', { name: 'I have read the garden’s rules' }).press('Space')
  await demo.getByRole('button', { name: 'Plot' }).click()
  await demo.getByRole('radio', { name: 'In the shade' }).click()

  // The summary takes focus in an effect: check the form there, with a plain required field in a closed row.
  const plain = demo.locator('input[aria-label="Plain"]')
  await demo.getByRole('textbox', { name: 'Email Address', includeHidden: true }).evaluate((email) => {
    const input = document.createElement('input')
    input.required = true
    input.ariaLabel = 'Plain'
    email.closest('[role="region"] > div')!.append(input)
    input.form!.addEventListener(
      'focusin',
      () => {
        input.form!.checkValidity()
        input.dataset.shown = String(!input.closest('[hidden]'))
      },
      { once: true },
    )
  })
  await join(demo).evaluate((button: HTMLButtonElement) => button.click())
  // At once, so that whoever checks can focus it.
  await expect(plain).toHaveAttribute('data-shown', 'true')
  await expect(openRows(demo)).toHaveText(['Email'])
  expect(errors).toEqual([])
})
