import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('agenda groups sessions under a dated day', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts when the demo's code content replaces the loading fallback. The tabs
  // are disabled until then, so wait for them before asserting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The rendered demo, without its code panel.
  const preview = demo.locator('[class*="__preview"]').first()

  // The timeline and its day are sections; the day holds the date head, scope and sessions.
  const day = preview.locator('section section')
  await expect(day).toHaveCount(1)

  // The day: an h3 date head and the scope caption stating the time zone once.
  const dateHead = preview.getByRole('heading', { level: 3 })
  await expect(dateHead).toHaveCount(1)
  await expect(day.getByRole('heading', { level: 3 })).toHaveText('Saturday, 3 October')
  await expect(day.getByText('All times are Eastern.', { exact: true })).toBeVisible()
  await expect(preview.getByText(/Eastern/)).toHaveCount(1)

  // Two sessions in one ordered list, each led by a decorative » marker.
  const list = day.getByRole('list')
  await expect(list).toHaveCount(1)
  await expect(list.evaluate((el) => el.tagName)).resolves.toBe('OL')
  const sessions = list.getByRole('listitem')
  await expect(sessions).toHaveCount(2)
  for (const session of await sessions.all()) {
    const marker = session.locator('svg')
    await expect(marker).toHaveCount(1)
    await expect(marker).toHaveAttribute('aria-hidden', 'true')
  }

  // Session titles are h4s inside their sessions, in source order, with their meta joined by
  // pipes.
  await expect(preview.getByRole('heading', { level: 4 })).toHaveCount(2)
  await expect(sessions.getByRole('heading', { level: 4 })).toHaveText([
    /^Warblers of the ravine\s\|\sWalk\s\|\s9–11 a\.m\.$/,
    /^Why meadows burn\s\|\sTalk\s\|\s1–2 p\.m\.$/,
  ])
  const session = (name: string) =>
    sessions.filter({ has: page.getByRole('heading', { level: 4, name: new RegExp(`^${name}`) }) })
  const warblers = session('Warblers of the ravine')
  const meadows = session('Why meadows burn')
  await expect(warblers).toHaveCount(1)
  await expect(meadows).toHaveCount(1)

  // A no-break space (U+00A0) precedes each pipe, so a pipe never starts a line.
  const warblersTitle = await warblers.getByRole('heading', { level: 4 }).textContent()
  expect(warblersTitle, 'a no-break space precedes each pipe').toBe(
    'Warblers of the ravine\u00a0| Walk\u00a0| 9–11 a.m.',
  )

  // "Happening now" is said in words, as a paragraph, on the first session only.
  await expect(preview.getByText('Happening now', { exact: true })).toHaveCount(1)
  await expect(warblers.locator('p', { hasText: 'Happening now' })).toBeVisible()
  await expect(meadows).not.toContainText('Happening now')
  await expect(warblers).toContainText('A slow loop with the bird count leaders.')
  await expect(meadows).toContainText('Our stewardship director on fire as a tool.')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
