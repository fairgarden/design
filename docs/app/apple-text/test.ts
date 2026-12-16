import { test, expect, type Locator, type Page } from '@playwright/test'
import { demos, openDemo, problemsIn } from '../text-scale/checks'

/*
 * Apple text sizes [D247]. Chromium can't take `font: -apple-system-body`,
 * so these set the root to the system's body size by hand and apply the
 * page's own `@supports` overrides, read from its stylesheets (iOS: the
 * one that needs `-webkit-touch-callout`; macOS: the one that excludes
 * it), as Safari would. The media queries stay at Chromium's 16 px, as an
 * iPhone's do whatever its Dynamic Type size.
 */

type Platform = 'ios' | 'mac'

/** Sets the root to the system body size and applies the platform's own overrides from the page's stylesheets. */
async function asApple(page: Page, platform: Platform, rootPx: number) {
  const overrides = await page.evaluate((platform) => {
    const found: string[] = []
    const walk = (rules: CSSRuleList) => {
      for (const rule of rules) {
        if (rule instanceof CSSSupportsRule && rule.conditionText.includes('-apple-system-body') && rule.conditionText.includes('-webkit-touch-callout')) {
          const ios = !/not\s*\(/.test(rule.conditionText)
          if (ios === (platform === 'ios')) for (const inner of rule.cssRules) if (inner instanceof CSSStyleRule) found.push(inner.style.cssText)
        } else if ('cssRules' in rule) walk((rule as CSSGroupingRule).cssRules)
      }
    }
    for (const sheet of document.styleSheets) walk(sheet.cssRules)
    return found.join(';')
  }, platform)
  expect(overrides, `the page's ${platform} overrides`).toContain('--fgd-rem')
  await page.addStyleTag({
    content: `html{font-size:${rootPx}px!important}:root{${overrides.replace(/;/g, ' !important;')}}`,
  })
  await page.waitForTimeout(300)
}

/** Every element's box and font size in a preview, to the tenth of a pixel. */
function layout(preview: Locator) {
  return preview.evaluate((root) =>
    [...root.querySelectorAll('*')].map((el) => {
      const r = el.getBoundingClientRect()
      return [r.x, r.y, r.width, r.height, parseFloat(getComputedStyle(el).fontSize)].map((n) => Math.round(n * 10) / 10).join(' ')
    }),
  )
}

test.describe('at the default text size', () => {
  for (const [platform, width, rootPx] of [
    ['ios', 390, 17],
    ['mac', 1440, 13],
  ] as const) {
    test.describe(`on ${platform === 'ios' ? 'iOS' : 'macOS'}`, () => {
      test.use({ viewport: { width, height: 900 } })
      for (const route of demos) {
        test(`${route} lays out as anywhere else`, async ({ page }) => {
          const preview = await openDemo(page, route)
          const before = await layout(preview)
          await asApple(page, platform, rootPx)
          expect(await layout(preview)).toEqual(before)
        })
      }
    })
  }
})

test.describe('at large text on an iPhone', () => {
  test.use({ viewport: { width: 390, height: 844 } })
  for (const route of demos) {
    // Dynamic Type's largest sizes, about 300%: the root at 3 × 17 px, the media queries still at 16.
    test(`${route} keeps its words in place`, async ({ page }) => {
      const preview = await openDemo(page, route)
      await asApple(page, 'ios', 51)
      expect(await problemsIn(preview)).toEqual([])
    })
  }
})

test('a field never goes below 16 px on iOS, so focusing it never zooms', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const preview = await openDemo(page, '/forms/input/demos/states')
  // Dynamic Type's smallest body is 14 px.
  await asApple(page, 'ios', 14)
  const sizes = await preview.locator('input, textarea').evaluateAll((fields) => fields.map((field) => parseFloat(getComputedStyle(field).fontSize)))
  expect(sizes.length).toBeGreaterThan(0)
  for (const size of sizes) expect(size).toBeGreaterThanOrEqual(16)
})
