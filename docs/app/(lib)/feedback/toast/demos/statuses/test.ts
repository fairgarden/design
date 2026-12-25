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
  // The site's one toast bar, mounted by its layout outside the demo.
  const bar = page.getByRole('region', { name: 'Notifications' })
  return { demo, bar }
}

test('statuses undoes a removal from the action toast', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const { demo, bar } = await openDemo(page)
  const remove = demo.getByRole('button', { name: 'Remove Items' })
  const status = demo.getByText(/^Trip list: \d+ items\./)

  await expect(status).toHaveText(/^Trip list: 3 items\./)
  await expect(status).toHaveAttribute('aria-live', 'polite')
  await expect(remove).toBeEnabled()

  await remove.click()
  await expect(remove).toBeDisabled()
  await expect(status).toHaveText(/^Trip list: 0 items\./)

  // An action toast: success glyph, title, description and an Undo cell; it persists.
  const toast = bar.getByRole('dialog', { name: '3 items removed' })
  await expect(toast).toBeVisible()
  await expect(toast).toHaveAccessibleDescription('They left your trip list.')
  await expect(toast.getByText('Success', { exact: true })).toBeVisible()
  // Base UI keeps the close button aria-hidden until the stack expands (hover or focus).
  await expect(toast.getByRole('button', { name: 'Close', includeHidden: true })).toBeVisible()

  // Undo runs busy: the cell reads "Undoing…" with aria-busy, then the toast closes.
  await toast.getByRole('button', { name: 'Undo' }).click()
  const busy = toast.getByRole('button', { name: 'Undoing…' })
  await expect(busy).toBeVisible()
  await expect(busy).toHaveAttribute('aria-busy', 'true')

  await expect(toast).toBeHidden()
  await expect(status).toHaveText(/^Trip list: 3 items\./)
  await expect(remove).toBeEnabled()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('statuses shows each status glyph and queues toasts one at a time', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const { demo, bar } = await openDemo(page)

  // Neutral: no glyph.
  await demo.getByRole('button', { name: 'Save Draft' }).click()
  const draft = bar.getByRole('dialog', { name: 'Draft saved' })
  await expect(draft).toBeVisible()
  await expect(draft).toHaveAccessibleDescription('Saved 2 minutes ago.')
  await expect(draft.getByRole('img')).toHaveCount(0)

  // Info queues on top: one toast shows at a time, with the count.
  await demo.getByRole('button', { name: 'Show Info' }).click()
  const info = bar.getByRole('dialog', { name: 'Trail map updated' })
  await expect(info).toBeVisible()
  await expect(info).toHaveAccessibleDescription('The Alder crossing detour is marked.')
  await expect(info.getByText('Information', { exact: true })).toBeVisible()
  await expect(info.getByText('1 of 2')).toBeVisible()
  await expect(draft).toBeHidden()

  // Closing it brings the waiting toast back, with no count. (The close button is aria-hidden
  // until the stack expands, so include hidden nodes to find it; the click expands it.)
  await info.getByRole('button', { name: 'Close', includeHidden: true }).click()
  await expect(info).toBeHidden()
  await expect(draft).toBeVisible()
  await expect(bar.getByText(/^\d+ of \d+$/)).toHaveCount(0)
  await draft.getByRole('button', { name: 'Close', includeHidden: true }).click()
  await expect(draft).toBeHidden()

  // Warning: its glyph, and it persists until dismissed.
  await demo.getByRole('button', { name: 'Show Warning' }).click()
  const warning = bar.getByRole('dialog', { name: 'Storm warning' })
  await expect(warning).toBeVisible()
  await expect(warning).toHaveAccessibleDescription('Ridge trails close at 3 pm today.')
  await expect(warning.getByText('Warning', { exact: true })).toBeVisible()
  await warning.getByRole('button', { name: 'Close', includeHidden: true }).click()
  await expect(warning).toBeHidden()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('statuses announces the error toast and dismisses it from the keyboard', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const { demo, bar } = await openDemo(page)
  const trigger = demo.getByRole('button', { name: 'Show Error' })
  await trigger.focus()
  await page.keyboard.press('Enter')

  // Danger is high priority: an alertdialog, announced assertively through an alert.
  // Until the bar is focused the toast itself is aria-hidden, so include hidden nodes.
  const title = 'Couldn’t sync your notes'
  const error = bar.getByRole('alertdialog', { name: title, includeHidden: true })
  await expect(error).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: title })).toHaveCount(1)
  await expect(error.getByText('Error', { exact: true })).toHaveCount(1)
  await expect(
    error.getByRole('button', { name: 'Try Again', includeHidden: true }),
  ).toBeVisible()
  const discard = error.getByRole('button', { name: 'Discard Notes', includeHidden: true })
  await expect(discard).toBeVisible()
  // A destructive action draws its label in the danger ink, unlike its neighbour.
  const ink = (locator: typeof discard) => locator.evaluate((element) => getComputedStyle(element).color)
  expect(await ink(discard)).not.toBe(
    await ink(error.getByRole('button', { name: 'Try Again', includeHidden: true })),
  )

  // F6 moves focus to the bar, Tab into the toast, and Esc dismisses it,
  // returning focus to the control that had it.
  await page.keyboard.press('F6')
  await expect(bar).toBeFocused()
  await expect(error).not.toHaveAttribute('aria-hidden', 'true')
  await page.keyboard.press('Tab')
  await expect(error).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(error).toBeHidden()
  await expect(trigger).toBeFocused()

  // Pointer: the destructive action closes it too.
  await trigger.click()
  await expect(error).toBeVisible()
  await error.getByRole('button', { name: 'Discard Notes', includeHidden: true }).click()
  await expect(error).toBeHidden()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('statuses closes neutral and info toasts after 6 s; warning and action toasts stay', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  // A fake clock, so the 6 s timeout is exercised without waiting in real time.
  await page.clock.install()

  const { demo, bar } = await openDemo(page)

  // Neutral: gone after its timeout.
  await demo.getByRole('button', { name: 'Save Draft' }).click()
  const draft = bar.getByRole('dialog', { name: 'Draft saved' })
  await expect(draft).toBeVisible()
  await page.clock.runFor(4000)
  await expect(draft).toBeVisible()
  await page.clock.runFor(4000)
  await expect(draft).toBeHidden()

  // Info: the same timeout.
  await demo.getByRole('button', { name: 'Show Info' }).click()
  const info = bar.getByRole('dialog', { name: 'Trail map updated' })
  await expect(info).toBeVisible()
  await page.clock.runFor(8000)
  await expect(info).toBeHidden()

  // Warning persists well past the timeout, until dismissed by pointer.
  await demo.getByRole('button', { name: 'Show Warning' }).click()
  const warning = bar.getByRole('dialog', { name: 'Storm warning' })
  await expect(warning).toBeVisible()
  await page.clock.runFor(20000)
  await expect(warning).toBeVisible()
  await warning.getByRole('button', { name: 'Close', includeHidden: true }).click()
  await expect(warning).toBeHidden()

  // An action toast persists too, until its action runs or it is dismissed.
  await demo.getByRole('button', { name: 'Remove Items' }).click()
  const removed = bar.getByRole('dialog', { name: '3 items removed' })
  await expect(removed).toBeVisible()
  await page.clock.runFor(20000)
  await expect(removed).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('what takes focus is scrolled clear of a toast, and one that stays gets room past the end of the page', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 })
  await page.goto(route)
  const preview = page.locator('.demo').first().locator('[class*="_preview"]').first()
  const toast = (words: string) => page.getByRole('region', { name: 'Notifications' }).getByText(words)
  const room = () => page.evaluate(() => [getComputedStyle(document.documentElement).scrollPaddingBlockEnd, getComputedStyle(document.body).paddingBlockEnd].map((length) => Number.parseFloat(length) || 0))

  await preview.getByRole('button', { name: 'Save Draft' }).click()
  await expect(toast('Draft saved')).toBeVisible()
  // One that goes by itself: the page's end would move as it does.
  await expect.poll(async () => (await room())[0]).toBeGreaterThanOrEqual(56)
  expect((await room())[1]).toBe(0)
  await page.getByRole('region', { name: 'Notifications' }).getByRole('button', { name: 'Close', includeHidden: true }).click()
  await expect.poll(room).toEqual([0, 0])

  await preview.getByRole('button', { name: 'Show Warning' }).click()
  await expect(toast('Storm warning')).toBeVisible()
  await expect.poll(async () => (await room())[1]).toBeGreaterThanOrEqual(56)
  const [focused, bar] = await page.evaluate(() => {
    const last = [...document.querySelectorAll<HTMLElement>('main a[href], main button')].filter((node) => node.offsetParent && !node.closest('[data-base-ui-portal]')).at(-1)!
    last.focus()
    return [last.getBoundingClientRect().bottom, document.querySelector('[class*="_viewport"][aria-label="Notifications"]')!.getBoundingClientRect().top]
  })
  expect(focused, 'the last link of the page stands above the bar').toBeLessThanOrEqual(bar)
})

test('statuses makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    prepare: async ({ page, preview }) => {
      // Warning and error toasts stay until closed, so no timer needs freezing.
      await preview.getByRole('button', { name: 'Show Warning' }).click()
      await preview.getByRole('button', { name: 'Show Error' }).click()
      const bar = page.getByRole('region', { name: 'Notifications' })
      await expect(bar.getByText('Couldn’t sync your notes')).toBeVisible()
    },
  })
})
