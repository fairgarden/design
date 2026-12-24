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

const saved = (demo: Locator, times: number) =>
  expect(demo.getByRole('status')).toHaveText(`Saved ${times} ${times === 1 ? 'time' : 'times'}`)

/** The page's own data has followed what was saved, and focus has had its time to settle. */
const settled = async (page: Page, demo: Locator) => {
  await expect(demo.locator('form')).not.toHaveAttribute('aria-busy', /.*/)
  await page.waitForTimeout(150)
}

/** Holds back what React does when it finds the time, as a page with more to do would: it then comes after the next frame. */
const slowDown = (page: Page) =>
  page.addInitScript(() => {
    const post = MessagePort.prototype.postMessage as (message: unknown) => void
    MessagePort.prototype.postMessage = function (this: MessagePort, message: unknown) {
      setTimeout(() => post.call(this, message), 40)
    }
  })

// The app's reset and Form's return of focus race each other: whichever comes first, and time after time.
for (const slow of [false, true]) {
  test(`focus stays on a control the reset draws anew, save after save${slow ? ', on a slow page' : ''}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    // Base UI says so in development when a default changes under a control. The browser's
    // own note about a stylesheet that was fetched early is not about the form.
    page.on('console', (message) => {
      if (message.type() !== 'error' && message.type() !== 'warning') return
      if (!/was preloaded using link preload/.test(message.text())) errors.push(message.text())
    })
    if (slow) await slowDown(page)
    const demo = await openDemo(page)
    const sunday = demo.getByRole('checkbox', { name: 'Sunday' })
    const save = demo.getByRole('button', { name: 'Save', exact: true })

    for (let time = 1; time <= 10; time += 1) {
      await sunday.press('Enter')
      await saved(demo, time)
      await settled(page, demo)
      await expect(sunday, `after save ${time}`).toBeFocused()
    }

    // The app's reset while someone is on a radio: the group keeps its one tab stop.
    const shared = demo.getByRole('radio', { name: 'I share it' })
    await shared.click()
    await save.press('Enter')
    await saved(demo, 11)
    await settled(page, demo)
    await shared.focus()
    await demo.locator('form').evaluate((form: HTMLFormElement) => form.reset())
    await expect(shared).toBeFocused()
    await expect(shared).toHaveAttribute('tabindex', '0')

    expect(errors).toEqual([])
  })
}

test('what was saved counts when it comes back an update after the reset', async ({ page }) => {
  // The page's data follows in a timeout of its own: far enough behind that it never joins the reset.
  await page.addInitScript(() => {
    const native = window.setTimeout
    window.setTimeout = ((task: TimerHandler, delay?: number) => native(task, delay || 60)) as typeof window.setTimeout
  })
  const demo = await openDemo(page)
  await demo.getByRole('checkbox', { name: 'Sunday' }).click()
  await demo.getByRole('radio', { name: 'I share it' }).click()
  await demo.getByRole('checkbox', { name: 'Send compost' }).click()
  await demo.getByRole('switch', { name: 'Open to visitors' }).click()

  // The second save posts what the first left in the controls.
  for (const time of [1, 2]) {
    await demo.getByRole('button', { name: 'Save', exact: true }).click()
    await saved(demo, time)
    await settled(page, demo)
    await expect(demo.getByRole('checkbox', { name: 'Sunday' })).toBeChecked()
    await expect(demo.getByRole('radio', { name: 'I share it' })).toBeChecked()
    await expect(demo.getByRole('checkbox', { name: 'Send compost' })).toBeChecked()
    await expect(demo.getByRole('switch', { name: 'Open to visitors' })).toBeChecked()
    expect(await posted(demo)).toEqual(
      expect.arrayContaining(['days=saturday', 'days=sunday', 'share=shared', 'compost=on', 'open=on']),
    )
  }
})

test('focus goes to the nearest button when what the submit came from is gone or shut away', async ({ page }) => {
  const demo = await openDemo(page)
  const save = demo.getByRole('button', { name: 'Save', exact: true })

  // A row's button takes the place of the one that left with its row; the last one's place goes to Save.
  await demo.getByRole('button', { name: 'Remove North bed' }).press('Enter')
  await saved(demo, 1)
  await expect(demo.getByRole('button', { name: 'Remove Pond bed' })).toBeFocused()
  await demo.getByRole('button', { name: 'Remove Pond bed' }).press('Enter')
  await saved(demo, 2)
  await settled(page, demo)
  await expect(save).toBeFocused()

  // The app closes the row that the field is in, and Enter pressed a button that is hidden.
  await demo.getByRole('button', { name: /^Notes/ }).click()
  await demo.getByRole('textbox', { name: 'Notes' }).fill('Water the plums')
  await demo.getByRole('textbox', { name: 'Notes' }).press('Enter')
  await saved(demo, 3)
  await expect(demo.getByRole('button', { name: /^Notes/ })).toHaveAttribute('aria-expanded', 'false')
  await expect(save).toBeFocused()
})

for (const by of ['keyboard', 'pointer']) {
  test(`focus comes back to a Select that saves and is drawn anew, by ${by}`, async ({ page }) => {
    const demo = await openDemo(page)
    const sunlight = demo.getByRole('combobox', { name: 'Sunlight' })
    const pick = async (name: string) => {
      if (by === 'pointer') {
        await sunlight.click()
        await page.getByRole('option', { name, exact: true }).click()
        return
      }
      await sunlight.press('Enter')
      const option = page.getByRole('option', { name, exact: true })
      for (let step = 0; step < 3 && !(await option.evaluate((element) => element === document.activeElement)); step += 1) {
        await page.keyboard.press('ArrowDown')
      }
      await page.keyboard.press('Enter')
    }

    for (const [time, name] of ['Half Shade', 'Shade'].entries()) {
      await pick(name)
      await saved(demo, time + 1)
      await settled(page, demo)
      await expect(sunlight).toHaveText(new RegExp(`^${name}`))
      await expect(sunlight).toBeFocused()
    }
    // A Space meant to scroll presses nobody's Remove.
    await page.keyboard.press('Space')
    await page.waitForTimeout(400)
    await saved(demo, 2)
    await expect(demo.getByRole('button', { name: /^Remove/ })).toHaveCount(2)
  })
}

for (const day of ['Saturday', 'Sunday']) {
  test(`focus stays on ${day} when the summary above it leaves with the save`, async ({ page }) => {
    const demo = await openDemo(page)
    await demo.getByRole('checkbox', { name: 'Saturday' }).press('Space')
    await demo.getByRole('checkbox', { name: 'Saturday' }).press('Enter')
    await expect(demo.getByRole('alert')).toBeFocused()

    // The summary keeps the focus it takes until someone presses something.
    await page.keyboard.press('Shift')
    const box = demo.getByRole('checkbox', { name: day })
    await box.press('Space')
    await box.press('Enter')
    await saved(demo, 1)
    await settled(page, demo)
    await expect(demo.getByRole('alert')).toHaveCount(0)
    await expect(box).toBeChecked()
    await expect(box).toBeFocused()
  })
}

test('focus is left alone when the form was sent from nowhere in it', async ({ page }) => {
  const demo = await openDemo(page)
  await demo.locator('form').evaluate((form: HTMLFormElement) => {
    ;(document.activeElement as HTMLElement | null)?.blur()
    form.requestSubmit(form.querySelector<HTMLButtonElement>('button[value^="remove:"]'))
  })
  await saved(demo, 1)
  await settled(page, demo)
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true)
})

test('a text field in a group keeps focus through a reset', async ({ page }) => {
  const demo = await openDemo(page)
  const other = demo.getByRole('textbox', { name: 'Other Days' })
  await other.fill('Some Tuesdays')
  await demo.locator('form').evaluate((form: HTMLFormElement) => form.reset())
  await expect(other).toHaveValue('')
  await expect(other).toBeFocused()
})

test('each box of a labelled group has its own name', async ({ page }) => {
  const demo = await openDemo(page)
  const group = demo.getByRole('group', { name: 'Work Days' })
  await expect(group.getByRole('checkbox')).toHaveCount(2)
  await expect(group.getByRole('checkbox').first()).toHaveAccessibleName('Saturday')
  await expect(group.getByRole('checkbox').last()).toHaveAccessibleName('Sunday')
})
