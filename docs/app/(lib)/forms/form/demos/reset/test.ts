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

/** What the form would post now. */
const posted = (demo: Locator) =>
  demo.locator('form').evaluate((form: HTMLFormElement) =>
    Array.from(new FormData(form)).map(([name, value]) => `${name}=${String(value)}`),
  )

test('a reset returns the drawn controls and what they post to their defaults', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)
  const start = await posted(demo)
  expect(start).toEqual(expect.arrayContaining(['plot=North 4', 'days=saturday', 'tools=own']))

  await demo.getByRole('checkbox', { name: 'Sunday' }).click()
  await demo.getByRole('radio', { name: 'I borrow from the shed' }).click()
  await demo.getByRole('switch', { name: 'Reminders' }).click()
  expect(await posted(demo)).toEqual(expect.arrayContaining(['days=sunday', 'tools=borrow', 'reminders=on']))

  await demo.getByRole('button', { name: 'Start Again' }).click()
  await expect(demo.getByRole('checkbox', { name: 'Sunday' })).not.toBeChecked()
  await expect(demo.getByRole('checkbox', { name: 'Saturday' })).toBeChecked()
  await expect(demo.getByRole('radio', { name: 'I bring my own' })).toBeChecked()
  await expect(demo.getByRole('switch', { name: 'Reminders' })).not.toBeChecked()
  expect(await posted(demo)).toEqual(start)

  // The controls work as before, and one with focus keeps it through a reset.
  const sunday = demo.getByRole('checkbox', { name: 'Sunday' })
  await sunday.press('Space')
  await expect(sunday).toBeChecked()
  await demo.locator('form').evaluate((form: HTMLFormElement) => form.reset())
  await expect(sunday).not.toBeChecked()
  await expect(sunday).toBeFocused()

  // A person who has scrolled on is not brought back.
  await page.evaluate(() => {
    const more = document.createElement('div')
    more.style.blockSize = '4000px'
    document.body.append(more)
    window.scrollTo({ top: 1500, behavior: 'instant' })
    document.querySelector<HTMLFormElement>('.demo form')?.reset()
  })
  await expect(sunday).toBeFocused()
  // Scrolling to a focused element is smooth, so give it time to show.
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => window.scrollY)).toBe(1500)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('a group whose radio has focus keeps it, and its place in the tab order, through a reset', async ({ page }) => {
  const demo = await openDemo(page)
  const own = demo.getByRole('radio', { name: 'I bring my own' })
  const borrow = demo.getByRole('radio', { name: 'I borrow from the shed' })
  await own.focus()
  await page.keyboard.press('ArrowDown')
  await expect(borrow).toBeChecked()
  await demo.locator('form').evaluate((form: HTMLFormElement) => form.reset())
  await expect(own).toBeChecked()
  await expect(borrow).toBeFocused()

  // Out of the group and back in, both ways.
  await page.keyboard.press('Tab')
  await expect(demo.getByRole('switch', { name: 'Reminders' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(demo.getByRole('radio').and(page.locator(':focus'))).toHaveCount(1)
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(demo.getByRole('radio').and(page.locator(':focus'))).toHaveCount(1)
})

test('a control of another form stays as it is when the form around it is reset', async ({ page }) => {
  const demo = await openDemo(page)
  const reminders = demo.getByRole('switch', { name: 'Reminders' })
  await reminders.click()
  await demo.locator('input[name="reminders"]').evaluate((input) => {
    const other = document.createElement('form')
    other.id = 'another-form'
    document.body.append(other)
    input.setAttribute('form', other.id)
  })
  await demo.getByRole('checkbox', { name: 'Sunday' }).click()
  await demo.getByRole('button', { name: 'Start Again' }).click()
  await expect(demo.getByRole('checkbox', { name: 'Sunday' })).not.toBeChecked()
  await expect(reminders).toBeChecked()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test("a pointer uses the browser's own checkboxes and radios, and sees them change", async ({ page }) => {
    await page.goto(route)
    const demo = page.locator('[class*="_preview"]').first()
    const inputs = demo.locator('input[type="checkbox"], input[type="radio"]')
    await expect(inputs).toHaveCount(5)
    for (const input of await inputs.all()) await expect(input).toBeInViewport({ ratio: 0.9 })
    const [saturday, , , borrow, reminders] = await inputs.all()

    // The labels are pressed, the inputs change, and a box that started ticked, a radio and a switch post it.
    await demo.getByText('I borrow from the shed').click()
    await demo.getByText('Reminders').click()
    await expect(borrow).toBeChecked()
    await expect(reminders).toBeChecked()
    expect(await posted(demo)).toEqual(['plot=North 4', 'days=saturday', 'tools=borrow', 'reminders=on'])
    await demo.getByText('Saturday').click()
    await expect(saturday).not.toBeChecked()
    expect(await posted(demo)).toEqual(['plot=North 4', 'tools=borrow', 'reminders=on'])
  })

  // What does not work yet, as the docs say: Base UI's markup would have to change. When this fails, say so there.
  test('a keyboard passes them by, and a box that started unticked posts no value', async ({ page }) => {
    await page.goto(route)
    const demo = page.locator('[class*="_preview"]').first()
    await demo.getByRole('textbox', { name: 'Plot' }).focus()
    await page.keyboard.press('Tab')
    await expect(demo.getByRole('button', { name: 'Start Again' })).toBeFocused()

    await demo.getByText('Sunday').click()
    await expect(demo.locator('input[type="checkbox"]').nth(1)).toBeChecked()
    expect(await posted(demo)).toEqual(['plot=North 4', 'days=saturday', 'days=', 'tools=own'])
  })
})
