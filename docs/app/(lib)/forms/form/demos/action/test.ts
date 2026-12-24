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

/** Lets the page scroll well past the form. */
const lengthen = (page: Page) =>
  page.evaluate(() => {
    const more = document.createElement('div')
    more.style.blockSize = '4000px'
    document.body.append(more)
  })

test('every control shows and posts what an action saved', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  // Base UI says so in development when a default changes under a control. The browser's
  // own note about a stylesheet that was fetched early is not about the form.
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return
    if (!/was preloaded using link preload/.test(message.text())) errors.push(message.text())
  })
  const demo = await openDemo(page)
  const save = demo.getByRole('button', { name: 'Save' })

  await demo.getByRole('checkbox', { name: 'Sunday' }).click()
  await demo.getByRole('radio', { name: 'I borrow from the shed' }).click()
  await demo.getByRole('checkbox', { name: 'Send me the newsletter' }).click()
  await demo.getByRole('switch', { name: 'Reminders' }).click()
  const chosen = await posted(demo)

  // Twice: what a control falls back to after the first save is what the second one posts.
  for (let time = 0; time < 2; time += 1) {
    await save.click()
    await expect(demo.locator('form')).toHaveAttribute('aria-busy', 'true')
    await expect(demo.locator('form')).not.toHaveAttribute('aria-busy', /.*/)
    await expect(demo.getByRole('status')).toHaveText('Saved: saturday, sunday, borrow, newsletter, reminders')
    await expect(demo.getByRole('checkbox', { name: 'Sunday' })).toBeChecked()
    await expect(demo.getByRole('radio', { name: 'I borrow from the shed' })).toBeChecked()
    await expect(demo.getByRole('checkbox', { name: 'Send me the newsletter' })).toBeChecked()
    await expect(demo.getByRole('switch', { name: 'Reminders' })).toBeChecked()
    expect(await posted(demo)).toEqual(chosen)
  }

  // And off again.
  await demo.getByRole('switch', { name: 'Reminders' }).click()
  await save.click()
  await expect(demo.getByRole('status')).toHaveText('Saved: saturday, sunday, borrow, newsletter')
  await expect(demo.getByRole('switch', { name: 'Reminders' })).not.toBeChecked()

  expect(errors).toEqual([])
})

test('focus is back where the form was submitted from, a control the reset drew anew included', async ({ page }) => {
  const demo = await openDemo(page)
  const newsletter = demo.getByRole('checkbox', { name: 'Send me the newsletter' })

  await newsletter.press('Space')
  await newsletter.press('Enter')
  await expect(demo.getByRole('status')).toHaveText('Saved: saturday, own, newsletter')
  await expect(newsletter).toBeFocused()

  const save = demo.getByRole('button', { name: 'Save' })
  await save.press('Enter')
  await expect(demo.locator('form')).toHaveAttribute('aria-busy', 'true')
  await expect(demo.locator('form')).not.toHaveAttribute('aria-busy', /.*/)
  await expect(save).toBeFocused()
})

test('the page stays where the person has scrolled while the form was busy', async ({ page }) => {
  const demo = await openDemo(page)
  await lengthen(page)

  const save = demo.getByRole('button', { name: 'Save' })
  await save.press('Enter')
  await expect(demo.locator('form')).toHaveAttribute('aria-busy', 'true')
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }))
  await expect(demo.locator('form')).not.toHaveAttribute('aria-busy', /.*/)
  await expect(save).toBeFocused()
  // Scrolling to a focused element is smooth, so give it time to show.
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => window.scrollY)).toBe(1500)
})

test('focus is left alone once the person has done something else', async ({ page }) => {
  const demo = await openDemo(page)
  await lengthen(page)

  await demo.getByRole('button', { name: 'Save' }).press('Enter')
  await expect(demo.locator('form')).toHaveAttribute('aria-busy', 'true')
  // A press on nothing in particular, below everything else.
  const scrolled = await page.evaluate(() => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
    return window.scrollY
  })
  await page.mouse.click(700, 500)
  await expect(demo.locator('form')).not.toHaveAttribute('aria-busy', /.*/)
  // Longer than the frame in which focus would have moved.
  await page.waitForTimeout(100)
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
  expect(await page.evaluate(() => window.scrollY)).toBe(scrolled)
})
