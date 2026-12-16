import { test, expect } from '@playwright/test'

/*
 * Large text on a phone [D246]: each demo here, on a 390 px phone with its
 * text at 300% (as `<meta name="text-scale" content="scale">` passes on a
 * reader's text size), keeps every word in its box and nothing wider than
 * its column outside a scroll area. The preview takes the phone page's
 * 16 px margin. Demos whose own layouts set fixed widths are left out.
 */
const demos = [
  '/actions/button/demos/color',
  '/actions/button/demos/destructive',
  '/actions/chip/demos/removable',
  '/actions/toggle/demos/groups',
  '/actions/toggle/demos/states',
  '/content/membership-card/demos/card',
  '/data/pipeline/demos/recruiting',
  '/feedback/avatar/demos/variants',
  '/feedback/badge/demos/variants',
  '/forms/combobox/demos/states',
  '/forms/date-field/demos/dates',
  '/forms/input/demos/states',
  '/forms/number-field/demos/states',
  '/forms/search/demos/states',
  '/forms/select/demos/states',
  '/navigation/file-tabs/demos/basic',
  '/navigation/stepper/demos/signup',
  '/navigation/table-of-contents/demos/bar',
  '/navigation/toolbar/demos/kinds',
]

test.use({ viewport: { width: 390, height: 844 } })

for (const route of demos) {
  test(`${route} keeps its words in place at 300% text on a phone`, async ({ page }) => {
    await page.goto(route)
    const preview = page.locator('.demo [class*="_preview"]').first()
    await expect(preview).toBeVisible({ timeout: 20_000 })
    await page.addStyleTag({ content: '.demo [class*="_preview"]{--demo-inset:16px!important} html{font-size:300%!important}' })
    await page.waitForTimeout(500)
    const problems = await preview.evaluate((root) => {
      const name = (el: Element) => `${el.tagName.toLowerCase()}.${[...el.classList].map((c) => c.replace(/^[A-Za-z0-9-]+_/, '')).join('.')} "${(el.textContent ?? '').trim().slice(0, 30)}"`
      const shown = (el: Element) => el.checkVisibility() && getComputedStyle(el).clipPath !== 'inset(50%)' && el.getBoundingClientRect().width > 1
      const scrolls = (el: Element) => /auto|scroll/.test(getComputedStyle(el).overflowX + getComputedStyle(el).overflowY)
      const box = root.getBoundingClientRect()
      const found: string[] = []
      for (const el of root.querySelectorAll('*')) {
        if (!shown(el)) continue
        const r = el.getBoundingClientRect()
        let inScroller = false
        for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (scrolls(p)) inScroller = true
        if (!inScroller && (r.right > box.right + 1 || r.left < box.left - 1)) found.push(`wider than its column: ${name(el)}`)
      }
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent!.trim() || !node.parentElement || !shown(node.parentElement)) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        const t = range.getBoundingClientRect()
        for (let el: Element | null = node.parentElement; el && el !== root; el = el.parentElement) {
          const s = getComputedStyle(el)
          if (scrolls(el) || s.textOverflow === 'ellipsis') break
          const drawn = /hidden|clip/.test(s.overflowX + s.overflowY) || (s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0) || s.backgroundColor !== 'rgba(0, 0, 0, 0)'
          if (!drawn) continue
          const b = el.getBoundingClientRect()
          if (t.right > b.right + 6 || t.left < b.left - 6 || t.bottom > b.bottom + 6 || t.top < b.top - 6) found.push(`words outside their box: ${name(el)}`)
          break
        }
      }
      return [...new Set(found)]
    })
    expect(problems).toEqual([])
  })
}
