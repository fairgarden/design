import path from 'node:path'
import { test, expect, type Locator } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

// A face's resolved scale step, and the named scale's own step, read on the same element.
const scaleStep = (face: Locator, alias: string, scale: string) =>
  face.evaluate(
    (element, [alias, scale]) => {
      const style = getComputedStyle(element)
      return [style.getPropertyValue(alias).trim(), style.getPropertyValue(scale).trim()]
    },
    [alias, scale] as const,
  )

test('color passes primary and secondary through to each face scope', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The preview pane: a CSS Module class, whose local name is stable across builds.
  const preview = demo.locator('[class*="__preview"]').first()

  const cards = preview.getByRole('article')
  await expect(cards).toHaveCount(3)

  const pairings = [
    { title: 'Scope defaults', meta: 'olive × green', primary: 'olive', secondary: 'green' },
    {
      title: 'Royal pairing',
      meta: 'primary="slate" secondary="indigo"',
      primary: 'slate',
      secondary: 'indigo',
    },
    {
      title: 'Clay pairing',
      meta: 'primary="olive" secondary="orange"',
      primary: 'olive',
      secondary: 'orange',
    },
  ]

  for (const [index, pairing] of pairings.entries()) {
    const card = cards.nth(index)
    await expect(card.getByRole('heading', { level: 3 })).toHaveText(pairing.title)
    await expect(card.getByRole('link', { name: pairing.title })).toHaveAttribute('href', '#color')
    await expect(card.getByText(pairing.meta, { exact: true })).toBeVisible()

    // Each card is faced: its face is a nested `white` Ground on the page ground. The face wraps
    // the card's content, so it is the first nested Ground in document order.
    const face = card.locator('[data-ground]').first()
    await expect(face).toHaveAttribute('data-ground', 'white')
    await expect(face).toHaveAttribute('data-scheme', 'page')

    // The face's --primary* and --secondary* ladders resolve to the pairing's scales.
    for (const step of [9, 12]) {
      const [primary, primaryScale] = await scaleStep(
        face,
        `--primary${step}`,
        `--${pairing.primary}${step}`,
      )
      expect(primary, `${pairing.title}: --primary${step}`).not.toBe('')
      expect(primary, `${pairing.title}: --primary${step}`).toBe(primaryScale)
    }
    const [secondary, secondaryScale] = await scaleStep(
      face,
      '--secondary9',
      `--${pairing.secondary}9`,
    )
    expect(secondary, `${pairing.title}: --secondary9`).not.toBe('')
    expect(secondary, `${pairing.title}: --secondary9`).toBe(secondaryScale)
  }

  // Each title link is a tab stop in reading order, and Enter follows it.
  const link = (name: string) => preview.getByRole('link', { name, exact: true })
  await link('Scope defaults').focus()
  await page.keyboard.press('Tab')
  await expect(link('Royal pairing')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(link('Clay pairing')).toBeFocused()
  await expect(page).not.toHaveURL(/#color$/)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#color$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('color follows a card title link by pointer', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  await expect(
    demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first(),
  ).toBeEnabled({ timeout: 30000 })
  const preview = demo.locator('[class*="__preview"]').first()

  await expect(page).not.toHaveURL(/#color$/)
  await preview.getByRole('link', { name: 'Royal pairing', exact: true }).click()
  await expect(page).toHaveURL(/#color$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
