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

test('a row still closing is a closed one: its link opens it again, and so does a refused form', async ({ page }) => {
  const demo = await openDemo(page)
  const names = ['Garden rules', 'Plot', 'Email', 'Phone']
  /** Presses one thing after another before the page draws again: faster than any reveal, on any machine. */
  const inOneGo = async (presses: Locator[]) => {
    const targets = await Promise.all(presses.map((press) => press.elementHandle()))
    await page.evaluate(async (elements) => {
      for (const element of elements) {
        ;(element as HTMLElement).click()
        // React answers a press before the next task.
        await new Promise((resolve) => queueMicrotask(() => queueMicrotask(() => resolve(null))))
      }
    }, targets)
  }
  /** Once every reveal has ended, the one open row, with the focus in it. */
  const settled = async (row: string, field: Locator) => {
    for (const name of names) {
      const panel = demo.getByRole('region', { name, exact: true, includeHidden: true })
      if (name === row) await expect(panel).not.toHaveAttribute('hidden')
      else await expect(panel).toHaveAttribute('hidden')
    }
    await expect(openRows(demo)).toHaveText([row])
    await expect(field).toBeFocused()
  }

  // The row of the failing field is closed by hand, and the form sent again.
  const rules = demo.getByRole('checkbox', { name: 'I have read the garden’s rules' })
  await join(demo).click()
  await settled('Garden rules', rules)
  await inOneGo([demo.getByRole('button', { name: 'Garden rules' }), join(demo)])
  await settled('Garden rules', rules)

  await rules.press('Space')
  await demo.getByRole('button', { name: 'Plot' }).click()
  await demo.getByRole('radio', { name: 'In the shade' }).click()
  await join(demo).click()
  await expect(demo.getByRole('alert')).toBeFocused()

  // One link of the summary, then another, whose row the first one has just closed.
  const phone = demo.getByRole('link', { name: 'Enter a phone number.' })
  const email = demo.getByRole('link', { name: 'Enter an email address.' })
  await inOneGo([phone, email])
  await settled('Email', demo.getByRole('textbox', { name: 'Email Address' }))
  await inOneGo([phone, email, phone])
  await settled('Phone', demo.getByRole('textbox', { name: 'Phone Number' }))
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
