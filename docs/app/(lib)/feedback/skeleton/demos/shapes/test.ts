import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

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
  // Scope assertions to the Demo's preview surface (a CSS Module class, whose local name is
  // stable across builds), so the code panel never matches.
  return demo.locator('[class*="_preview"]').first()
}

test('shapes covers a control at its own size, and a line at its type’s', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  // Each is as big as what is under it, which nobody can see or reach.
  const covers = demo.locator('[class*="_covers"]')
  await expect(covers).toHaveCount(5)
  for (const cover of await covers.all()) {
    const { own, child, visibility } = await cover.evaluate((element) => {
      const size = ({ offsetWidth, offsetHeight }: HTMLElement) => [offsetWidth, offsetHeight]
      const inner = element.firstElementChild as HTMLElement
      return { own: size(element as HTMLElement), child: size(inner), visibility: getComputedStyle(inner).visibility }
    })
    expect(own).toEqual(child)
    expect(own[0]).toBeGreaterThan(40)
    expect(visibility).toBe('hidden')
  }
  await expect(demo.getByRole('textbox')).toHaveCount(0)
  await expect(demo.getByRole('button')).toHaveCount(0)

  // One line in a heading, three in a paragraph, each a line of its type.
  const lines = await demo.evaluate((preview) =>
    ['h3', 'p'].map((name) => {
      const element = preview.querySelector(name) as HTMLElement
      return element.offsetHeight / parseFloat(getComputedStyle(element).lineHeight)
    }),
  )
  // And each mark covers the letters of its line: as tall as they are, from ascender to descender.
  const marks = await demo.evaluate((preview) =>
    ['h3', 'p'].map((name) => {
      const element = preview.querySelector(name) as HTMLElement
      const { top, height } = getComputedStyle(element.querySelector('[class*="_text"]')!, '::after')
      const { fontSize, lineHeight } = getComputedStyle(element)
      const middle = parseFloat(top) + parseFloat(height) / 2 - parseFloat(lineHeight) / 2
      return { height: parseFloat(height) / parseFloat(fontSize), below: middle / parseFloat(fontSize) }
    }),
  )
  for (const { height, below } of marks) {
    expect(height).toBeCloseTo(1, 1)
    expect(below).toBeCloseTo(0.07, 1)
  }

  expect(lines[0]).toBeCloseTo(1, 1)
  expect(lines[1]).toBeCloseTo(3, 1)
  // Each on a line of its own, rather than as many as there is room for.
  const displays = await demo
    .locator('p')
    .first()
    .locator('[class*="_text"]')
    .evaluateAll((marks) => marks.map((mark) => getComputedStyle(mark).display))
  expect(displays).toEqual(['block', 'block', 'block'])

  // What is known is there to be read by eye.
  await expect(demo.getByText('Name', { exact: true })).toBeVisible()
  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

for (const width of [1280, 320]) {
  test(`shapes takes as many lines as the words it is given, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const demo = await openDemo(page)
    const { marked, plain, lines } = await demo.locator('[data-words]').evaluate((element: HTMLElement) => {
      const marked = element.offsetHeight
      const lines = element.firstElementChild!.getClientRects().length
      element.textContent = element.textContent
      return { marked, plain: element.offsetHeight, lines }
    })
    expect(marked).toBe(plain)
    expect(lines).toBeGreaterThan(1)
    // They are there for their length, not to be read.
    await expect(demo.getByRole('paragraph').filter({ hasText: 'The trail is open' })).toHaveCount(0)
  })
}
