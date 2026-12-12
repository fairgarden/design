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

test('grounds has its marks in the first paint, before any script', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto(route)
  const ground = page.locator('section[data-ground="rose"]').first()
  const [under, mark] = await Promise.all([
    ground.evaluate((element) => getComputedStyle(element).backgroundColor),
    ground.locator('[class*="_round"]').evaluate((element) => getComputedStyle(element, '::after').backgroundColor),
  ])
  // As one format, so that the same color said two ways is not taken for two.
  const same = await page.evaluate(
    ([a, b]) => {
      const paint = (color: string) => {
        const context = document.createElement('canvas').getContext('2d')!
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
        return [...context.getImageData(0, 0, 1, 1).data].join()
      }
      return paint(a) === paint(b)
    },
    [under, mark],
  )
  expect(same).toBe(false)
  await context.close()
})

test('grounds mixes each mark from the ground it is on', async ({ page }) => {
  const demo = await openDemo(page)
  await expect(demo.locator('[aria-busy="true"]')).toHaveCount(4)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const colors = await demo.locator('section[data-ground]').evaluateAll((grounds) =>
    grounds.map((ground) => [
      getComputedStyle(ground).backgroundColor,
      getComputedStyle(ground.querySelector('[class*="_round"]')!, '::after').backgroundColor,
    ]),
  )
  expect(colors).toHaveLength(4)
  // A color of its own on each, and never the ground's.
  expect(new Set(colors.map(([, mark]) => mark)).size).toBe(4)
  for (const [ground, mark] of colors) expect(mark).not.toBe(ground)
})
