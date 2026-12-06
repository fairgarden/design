import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

// Each ground and the scope it writes: paper follows the page (no data-theme),
// forest is always dark. Listed in reading order.
const grounds = [
  { label: 'paper', preset: 'paper', scheme: 'page', theme: null },
  { label: 'forest field', preset: 'forest', scheme: 'dark', theme: 'dark' },
] as const

async function open(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="__preview"]').first()
}

// The Ground section that directly holds a name label: the nearest `section[data-ground]`
// ancestor of the label, so an enclosing page ground never matches.
const face = (preview: Locator, label: string) =>
  preview.getByText(label, { exact: true }).locator('xpath=ancestor::section[@data-ground][1]')

// The EmptyState root: the nearest `div[data-ground]` above its heading (the frame between
// them writes no scope).
const emptyIn = (scope: Locator) =>
  scope.getByRole('heading', { level: 3 }).locator('xpath=ancestor::div[@data-ground][1]')

test('grounds re-scopes one h3 empty state, frame and action to paper and forest', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await open(page)

  await expect(
    preview.getByRole('heading', { level: 3, name: 'Nothing here yet', exact: true }),
  ).toHaveCount(grounds.length)
  await expect(preview.getByRole('button', { name: 'See Past Events', exact: true })).toHaveCount(
    grounds.length,
  )

  for (const { label, preset, scheme, theme } of grounds) {
    const ground = face(preview, label)
    await expect(ground).toHaveCount(1)
    await expect(ground).toBeVisible()
    await expect(ground).toHaveAttribute('data-ground', preset)
    await expect(ground).toHaveAttribute('data-scheme', scheme)
    if (theme) await expect(ground).toHaveAttribute('data-theme', theme)
    else await expect(ground).not.toHaveAttribute('data-theme', /.+/)

    // Exactly one empty state per ground, re-resolving against the scope it sits in.
    const empty = emptyIn(ground)
    await expect(empty).toHaveCount(1)
    await expect(empty).toHaveClass(/framed/)
    await expect(empty).toHaveAttribute('data-ground', preset)
    await expect(empty).toHaveAttribute('data-scheme', scheme)
    // Not filtered, so not a status region.
    await expect(empty).not.toHaveAttribute('role', /.+/)
    // Its dashed frame outline is decorative and unfocusable.
    const outline = empty.locator(':scope > div > svg[aria-hidden="true"]')
    await expect(outline).toHaveAttribute('focusable', 'false')
    await expect(outline.locator('rect')).toHaveCount(1)

    // Heading, text, action, in that order: an h3, a paragraph and a button.
    await expect(empty.locator('h3, p, button')).toHaveText([
      'Nothing here yet',
      'New events appear every Monday.',
      'See Past Events',
    ])
    await expect(empty.getByRole('paragraph')).toHaveText('New events appear every Monday.')
    // The ground's name label sits outside the empty state.
    await expect(empty.getByText(label, { exact: true })).toHaveCount(0)

    // The default outline Button, scoped like its ground.
    const action = empty.getByRole('button', { name: 'See Past Events', exact: true })
    await expect(action).toBeEnabled()
    await expect(action).toHaveClass(/outline/)
    await expect(action).toHaveAttribute('data-ground', preset)
    await expect(action).toHaveAttribute('data-scheme', scheme)
  }

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('grounds tabs from the paper action to the forest action and back', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await open(page)
  const action = (label: string) =>
    face(preview, label).getByRole('button', { name: 'See Past Events', exact: true })
  const paper = action('paper')
  const forest = action('forest field')

  // The frame outline and name labels take no focus: Tab goes straight to the next action.
  await paper.focus()
  await expect(paper).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(forest).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(paper).toBeFocused()

  await forest.click()
  await expect(forest).toBeFocused()
  // The actions are the only controls in the preview.
  await expect(preview.getByRole('button')).toHaveCount(grounds.length)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
