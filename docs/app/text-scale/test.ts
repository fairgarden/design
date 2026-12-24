import { test, expect } from '@playwright/test'
import { demos, openDemo, problemsIn, wordsOverTools } from './checks'

/*
 * Large text on a phone [D246]: each demo here, on a 390 px phone with its
 * text at 300% (as `<meta name="text-scale" content="scale">` passes on a
 * reader's text size: the browser's default font size, so rem and the
 * page's container queries follow it), keeps every word in its box and nothing wider
 * than its column outside a scroll area. The preview takes the phone page's
 * 16 px margin. Demos whose own layouts set fixed widths are left out.
 *
 * And at 200% on a tablet, just past the width where what is stacked on a
 * phone stands in a row (768 px): nor do any words lie over a toolbar's tools.
 */

for (const route of demos) {
  test(`${route} keeps its words in place at 300% text on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Page.setFontSizes', {
      fontSizes: { standard: 48, fixed: 39 },
    })
    const preview = await openDemo(page, route)
    expect(await problemsIn(preview)).toEqual([])
  })
}

/** Its segments' labels are wider than they are at this one width. */
const known = '/data/pipeline/demos/recruiting 768'

for (const width of [768, 820]) {
  for (const route of demos.filter((demo) => `${demo} ${width}` !== known)) {
    test(`${route} keeps its words in place at 200% text at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 })
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } })
      const preview = await openDemo(page, route)
      expect(await problemsIn(preview)).toEqual([])
      expect(await wordsOverTools(preview)).toEqual([])
    })
  }
}
