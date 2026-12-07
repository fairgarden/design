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
  // The standalone route renders a single demo.
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // Scope queries to the rendered preview, not the code panel beside it. `first()`: the outermost
  // match is the preview itself; descendants may carry `__preview` in their class names too.
  return demo.locator('[class*="__preview"]').first()
}

const events = [
  { title: 'Night walk at Hemlock Ravine', date: '2026-10-03', key: '03 / 10', meta: 'In person · 7 p.m.' },
  { title: 'Seed swap', date: '2026-10-11', key: '11 / 10', meta: 'In person · 10 a.m.' },
  { title: 'Stream ecology talk', date: '2026-09-12', key: '12 / 09', meta: 'Virtual · Past' },
]
const [walk, swap, talk] = events

/** A row, found by its title heading. */
function rowOf(preview: Locator, page: Page, title: string) {
  return preview
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { level: 3, name: title }) })
}

/** The visible Register buttons: closed panels stay in the DOM (hidden until found) but unseen. */
function visibleRegister(scope: Locator) {
  return scope.getByRole('button', { name: 'Register' }).filter({ visible: true })
}

test('event lists dated rows with collapsed disclosure titles', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await openDemo(page)

  // Event rows are an unordered list, not ranked.
  const list = preview.getByRole('list')
  await expect(list).toHaveCount(1)
  await expect(list).toHaveJSProperty('tagName', 'UL')
  const rows = list.getByRole('listitem')
  await expect(rows).toHaveCount(events.length)
  // Rows keep the source order.
  await expect(list.getByRole('heading', { level: 3 })).toHaveText(events.map((event) => event.title))

  for (const event of events) {
    const row = rowOf(preview, page, event.title)
    await expect(row).toHaveCount(1)
    // The date key is a machine-readable time, in the key column outside the heading.
    const time = row.locator('time')
    await expect(time).toHaveText(event.key)
    await expect(time).toHaveAttribute('datetime', event.date)
    await expect(row.getByRole('heading', { level: 3 }).locator('time')).toHaveCount(0)
    // The title is the trigger, inside the h3 heading, collapsed to start.
    const trigger = row.getByRole('heading', { level: 3 }).getByRole('button', { name: event.title })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).not.toHaveAttribute('data-panel-open')
    // The meta line shows in both states, outside the heading; past events say "Past" in words.
    await expect(row.getByText(event.meta, { exact: true })).toBeVisible()
    await expect(row.getByRole('heading', { level: 3 })).not.toContainText(event.meta)
  }

  // Past events are never dimmed or disabled.
  await expect(rowOf(preview, page, talk.title).getByRole('button', { name: talk.title })).toBeEnabled()

  // No details are open.
  await expect(visibleRegister(preview)).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('event rows expand and collapse by pointer and keyboard', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await openDemo(page)
  const walkRow = rowOf(preview, page, walk.title)
  const swapRow = rowOf(preview, page, swap.title)
  const talkRow = rowOf(preview, page, talk.title)
  const walkTrigger = walkRow.getByRole('button', { name: walk.title })
  const swapTrigger = swapRow.getByRole('button', { name: swap.title })
  const talkTrigger = talkRow.getByRole('button', { name: talk.title })

  // Pointer: open the first row, revealing its details.
  await walkTrigger.click()
  await expect(walkTrigger).toHaveAttribute('aria-expanded', 'true')
  await expect(walkTrigger).toHaveAttribute('data-panel-open')
  await expect(walkRow.getByText('Meet at the north kiosk.')).toBeVisible()
  // Host and entrance are term/definition pairs.
  await expect(walkRow.getByRole('term')).toHaveText(['Host', 'Entrance'])
  await expect(walkRow.getByRole('definition')).toHaveText(['Ana Díaz', 'North lot'])
  await expect(visibleRegister(walkRow)).toHaveCount(1)
  // The trigger controls the panel that holds the details.
  const panelId = await walkTrigger.getAttribute('aria-controls')
  expect(panelId, 'the open trigger names its panel').toBeTruthy()
  await expect(
    page.locator(`[id="${panelId}"]`).getByRole('button', { name: 'Register' }),
  ).toBeVisible()
  // Rows expand independently: the others stay collapsed.
  await expect(visibleRegister(preview)).toHaveCount(1)
  await expect(swapTrigger).toHaveAttribute('aria-expanded', 'false')
  await expect(talkTrigger).toHaveAttribute('aria-expanded', 'false')

  // Pointer again closes it.
  await walkTrigger.click()
  await expect(walkTrigger).toHaveAttribute('aria-expanded', 'false')
  await expect(visibleRegister(preview)).toHaveCount(0)

  // Keyboard: Enter opens the second row, focus stays on its title.
  await swapTrigger.focus()
  await page.keyboard.press('Enter')
  await expect(swapTrigger).toHaveAttribute('aria-expanded', 'true')
  await expect(swapTrigger).toBeFocused()
  await expect(visibleRegister(swapRow)).toHaveCount(1)

  // Tab moves into the open details, to its Register button.
  await page.keyboard.press('Tab')
  await expect(visibleRegister(swapRow)).toBeFocused()
  // Tab on reaches the next row's title, skipping nothing else in between.
  await page.keyboard.press('Tab')
  await expect(talkTrigger).toBeFocused()

  // Space opens the past event too; it is still interactive, never disabled.
  await expect(talkTrigger).toBeEnabled()
  await page.keyboard.press('Space')
  await expect(talkTrigger).toHaveAttribute('aria-expanded', 'true')
  await expect(visibleRegister(preview)).toHaveCount(2)

  // Shift+Tab back (past the open Register) to the second title and close it with Space.
  await page.keyboard.press('Shift+Tab')
  await expect(visibleRegister(swapRow)).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(swapTrigger).toBeFocused()
  await page.keyboard.press('Space')
  await expect(swapTrigger).toHaveAttribute('aria-expanded', 'false')
  await expect(swapTrigger).toBeFocused()
  await expect(talkTrigger).toHaveAttribute('aria-expanded', 'true')
  await expect(visibleRegister(preview)).toHaveCount(1)
  await expect(visibleRegister(talkRow)).toHaveCount(1)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
