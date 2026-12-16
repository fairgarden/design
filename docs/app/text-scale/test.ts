import { test, expect } from '@playwright/test'
import { demos, openDemo, problemsIn } from './checks'

/*
 * Large text on a phone [D246]: each demo here, on a 390 px phone with its
 * text at 300% (as `<meta name="text-scale" content="scale">` passes on a
 * reader's text size: the browser's default font size, so rem and the
 * page's container queries follow it), keeps every word in its box and nothing wider
 * than its column outside a scroll area. The preview takes the phone page's
 * 16 px margin. Demos whose own layouts set fixed widths are left out.
 */

test.use({ viewport: { width: 390, height: 844 } })

for (const route of demos) {
  test(`${route} keeps its words in place at 300% text on a phone`, async ({ page }) => {
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Page.setFontSizes', {
      fontSizes: { standard: 48, fixed: 39 },
    })
    const preview = await openDemo(page, route)
    expect(await problemsIn(preview)).toEqual([])
  })
}
