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

test('kinds builds a framed trail, an illustrated sticker and an inline sentence', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await open(page)
  // Each EmptyState root writes its scope attributes: the nearest `div[data-ground]` above its
  // text paragraph (the frame between them writes none).
  const root = (text: string) =>
    preview
      .getByRole('paragraph')
      .filter({ hasText: text })
      .locator('xpath=ancestor::div[@data-ground][1]')

  // Two h3 headings and two actions, in reading order; the inline kind has neither.
  await expect(preview.getByRole('heading', { level: 3 })).toHaveText([
    'No saved trails yet',
    'No sightings this week',
  ])
  await expect(preview.getByRole('button')).toHaveText(['Browse Trails', 'Log a Sighting'])

  // Framed (default): the dashed frame outline, the decorative trail, an outline action.
  const framed = root('Save a trail from its page and it will wait for you here.')
  await expect(framed).toHaveCount(1)
  await expect(framed).toHaveClass(/framed/)
  await expect(framed).toHaveAttribute('data-ground', 'paper')
  const framedOutline = framed.locator(':scope > div > svg[aria-hidden="true"]')
  await expect(framedOutline).toHaveAttribute('focusable', 'false')
  await expect(framedOutline.locator('rect')).toHaveCount(1)
  // The trail is a decorative div holding the drawn ornament, placed before the heading.
  const trail = framed.locator(':scope > div > div[aria-hidden="true"]:has(svg)')
  await expect(trail).toHaveCount(1)
  await expect(framed.locator(':scope > div > *:not(svg)')).toHaveCount(4)
  await expect(framed.locator('h3, p, button')).toHaveText([
    'No saved trails yet',
    'Save a trail from its page and it will wait for you here.',
    'Browse Trails',
  ])
  const browse = framed.getByRole('button', { name: 'Browse Trails', exact: true })
  await expect(browse).toBeEnabled()
  await expect(browse).toHaveClass(/outline/)

  // Illustrated: framed too, with a decorative sticker drawing and the solid action.
  const illustrated = root('Be the first to log a bird on the preserve.')
  await expect(illustrated).toHaveCount(1)
  await expect(illustrated).toHaveClass(/illustrated/)
  await expect(illustrated).not.toHaveClass(/framed/)
  await expect(illustrated.locator(':scope > div > svg[aria-hidden="true"] > rect')).toHaveCount(1)
  const drawing = illustrated.locator('div[aria-hidden="true"]:has(svg[viewBox="0 0 152 152"])')
  await expect(drawing).toHaveCount(1)
  await expect(drawing).toBeVisible()
  await expect(illustrated.getByRole('heading', { level: 3 })).toHaveText('No sightings this week')
  const log = illustrated.getByRole('button', { name: 'Log a Sighting', exact: true })
  await expect(log).toBeEnabled()
  await expect(log).toHaveClass(/solid/)

  // A drawing or a trail, never both.
  await expect(framed.locator('svg[viewBox="0 0 152 152"]')).toHaveCount(0)
  await expect(illustrated.locator(':scope > div > div[aria-hidden="true"]')).toHaveCount(1)

  // Inline: one sentence, no frame, ornament, heading or action.
  const inline = root('Readings will appear here after the first sync.')
  await expect(inline).toHaveCount(1)
  await expect(inline).toHaveClass(/inline/)
  await expect(inline.locator('svg')).toHaveCount(0)
  await expect(inline.locator('[aria-hidden="true"]')).toHaveCount(0)
  await expect(inline.getByRole('heading')).toHaveCount(0)
  await expect(inline.getByRole('button')).toHaveCount(0)
  await expect(inline.getByRole('paragraph')).toHaveText(
    'Readings will appear here after the first sync.',
  )

  // None of them is filtered, so none is a status region.
  for (const r of [framed, illustrated, inline]) await expect(r).not.toHaveAttribute('role', /.+/)
  await expect(preview.getByRole('status')).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds tabs between the two actions, skipping the decorative ornaments', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await open(page)
  const browse = preview.getByRole('button', { name: 'Browse Trails', exact: true })
  const log = preview.getByRole('button', { name: 'Log a Sighting', exact: true })

  // The trail, frame outline and drawing take no focus: Tab goes straight to the next action.
  await browse.focus()
  await expect(browse).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(log).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(browse).toBeFocused()

  await log.click()
  await expect(log).toBeFocused()
  // The actions are the only controls in the preview.
  await expect(preview.getByRole('button')).toHaveCount(2)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
