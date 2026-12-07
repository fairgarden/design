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
  // The preview remounts when the demo's code content replaces the loading fallback. The tabs
  // are disabled until then, so wait for them before asserting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The Demo's preview surface (a CSS Module class, whose local name is stable across builds),
  // so the code panel's source text never matches the rendered tags.
  return demo.locator('[class*="__preview"]').first()
}

/** A tag's root element (a `span`, or an `a` when linked), found by its label text. */
function tagByLabel(scope: Locator, label: string) {
  return scope.getByText(label, { exact: true }).locator('xpath=..')
}

/** A tag's subject icon: a decorative SVG in an aria-hidden wrapper. */
function iconOf(tag: Locator) {
  return tag.locator(':scope > span[aria-hidden="true"] > svg')
}

test('color shows the scope accent and the primary and secondary scales', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const labels = ['Scope accent', 'Indigo taxonomy', 'Orange taxonomy', 'Primary plum']
  const tags = labels.map((label) => tagByLabel(demo, label))

  // Four plain tags, each with its icon; none are links.
  await expect(demo.getByRole('link')).toHaveCount(0)
  for (const tag of tags) {
    await expect(tag).toBeVisible()
    await expect(tag).toHaveJSProperty('tagName', 'SPAN')
    await expect(iconOf(tag)).toHaveCount(1)
    // Outside a Ground the tag inherits the default paper scope.
    await expect(tag).toHaveAttribute('data-ground', 'paper')
    await expect(tag).toHaveAttribute('data-scheme', 'page')
  }

  // Colors are read from computed styles, so the test follows what the reader sees rather than
  // the class names behind it.
  const [scope, indigo, orange, plum] = tags
  const color = (locator: Locator) =>
    locator.evaluate((element) => getComputedStyle(element).color)
  const iconColor = (tag: Locator) => color(iconOf(tag).locator('xpath=..'))
  const labelOf = (tag: Locator) => tag.locator(':scope > span:not([aria-hidden])')

  // The icon is the tag's only color: the scope-accent label keeps the text ink.
  const scopeIcon = await iconColor(scope)
  const scopeLabel = await color(labelOf(scope))
  expect(scopeLabel).not.toBe(scopeIcon)

  // `secondary` colors the icon only: indigo and orange icons differ from the scope accent and
  // from each other, while their labels keep the scope-accent label's ink.
  const indigoIcon = await iconColor(indigo)
  const orangeIcon = await iconColor(orange)
  expect(indigoIcon).not.toBe(scopeIcon)
  expect(orangeIcon).not.toBe(scopeIcon)
  expect(indigoIcon).not.toBe(orangeIcon)
  expect(await color(labelOf(indigo))).toBe(scopeLabel)
  expect(await color(labelOf(orange))).toBe(scopeLabel)

  // `primary` inks the label: the plum label differs from the default ink.
  expect(await color(labelOf(plum))).not.toBe(scopeLabel)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
