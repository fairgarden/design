import path from 'node:path'
import { test, expect } from '@playwright/test'

const route = path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

// That it holds against every ink on them is checked in the package's own test/highlight.test.js.
for (const colorScheme of ['light', 'dark'] as const) {
  test(`one yellow in each mode is behind the words on every ground, in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto(route)
    const preview = page.locator('.demo').first().locator('[class*="_preview"]').first()
    // Four pieces across a change, and the one being read: on the 8 page grounds, night and the 7 fields.
    const fills = await preview.locator('mark').evaluateAll((marks) =>
      marks.map((mark) => {
        const ground = mark.closest('[data-tone]')!
        const dark = ground.matches('[data-scheme="dark"]') || (ground.matches('[data-scheme="page"]') && matchMedia('(prefers-color-scheme: dark)').matches)
        return [dark ? 'dark' : 'light', mark.parentElement!.closest('[data-fgd-paragraph]') ? 'marked' : 'read', getComputedStyle(mark).backgroundColor].join(' ')
      })
    )
    expect(fills).toHaveLength(16 * 5)
    // Two modes of ground, two fills in each.
    expect(new Set(fills).size).toBe(4)
    expect(new Set(fills.map((fill) => fill.replace(/^\w+ \w+ /, ''))).size).toBe(4)
  })
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`grounds matches its screenshot, in ${colorScheme} mode`, { tag: '@screenshot' }, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await page.goto(route)
    await page.waitForLoadState('networkidle')
    await page.evaluate(() => document.fonts.ready)
    await expect(page.locator('.demo').first().locator('[class*="_preview"]').first()).toHaveScreenshot(`grounds-${colorScheme}.png`)
  })
}
