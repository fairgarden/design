import { expect, type Locator, type Page } from '@playwright/test'

/*
 * What the large-text suites share: the demos they check, opening one on a
 * phone page, and the check itself, that every word stays in its box and
 * nothing is wider than its column outside a scroll area.
 */

/** The demos whose layouts reflow for large text; those with fixed widths of their own are left out. */
export const demos = [
  '/actions/button/demos/color',
  '/actions/button/demos/destructive',
  '/actions/chip/demos/removable',
  '/actions/link/demos/kinds',
  '/actions/toggle/demos/groups',
  '/actions/toggle/demos/states',
  '/content/code-block/demos/variants',
  '/content/annotated-text/demos/amendment',
  '/content/comments/demos/discussion',
  '/content/comments/demos/narrow',
  '/content/index-rows/demos/kinds',
  '/content/mark/demos/comments',
  '/content/membership-card/demos/card',
  '/content/motion/demos/amendment',
  '/content/pricing/demos/prices',
  '/content/pricing/demos/tiers',
  '/content/text-diff/demos/commented',
  '/content/timeline/demos/agenda',
  '/content/timeline/demos/trail',
  '/data/chart/demos/bars',
  '/data/chart/demos/lines',
  '/data/filter-bar/demos/members',
  '/data/ledger/demos/budget',
  '/data/pipeline/demos/recruiting',
  '/data/sortable-list/demos/agenda',
  '/data/spec-sheet/demos/glance',
  '/data/table/demos/records',
  '/disclosure/faq/demos/variants',
  '/feedback/avatar/demos/variants',
  '/feedback/badge/demos/variants',
  '/feedback/meter/demos/kinds',
  '/feedback/progress/demos/kinds',
  '/feedback/tag/demos/variants',
  '/forms/checkbox/demos/kinds',
  '/forms/combobox/demos/states',
  '/forms/date-field/demos/dates',
  '/forms/field/demos/grounds',
  '/forms/file-upload/demos/attachments',
  '/forms/input/demos/states',
  '/forms/number-field/demos/states',
  '/forms/search/demos/states',
  '/forms/select/demos/states',
  '/forms/slider/demos/states',
  '/forms/switch/demos/color',
  '/forms/switch/demos/states',
  '/navigation/file-tabs/demos/documents',
  '/navigation/sidebar-nav/demos/workspace',
  '/navigation/stepper/demos/signup',
  '/navigation/table-of-contents/demos/bar',
  '/navigation/tabs/demos/variants',
  '/overview/examples/demos/donation',
  '/overview/examples/demos/members',
  '/overview/examples/demos/not-found',
  '/overview/examples/demos/sign-in',
  '/navigation/text-toolbar/demos/comment',
  '/navigation/text-toolbar/demos/several',
  '/navigation/toolbar/demos/kinds',
  '/navigation/tree/demos/documents',
  '/overlays/menu/demos/actions',
  '/overlays/popover/demos/sides',
  '/overlays/search-dialog/demos/basic',
  '/page/announcement-bar/demos/bars',
  '/page/cta-block/demos/kinds',
  '/page/footer/demos/guide',
  '/page/hero/demos/technical',
  '/page/newsletter/demos/straddle',
  '/page/section-header/demos/kinds',
]

/** Opens a demo's preview with the phone page's 16 px margin. */
export async function openDemo(page: Page, route: string): Promise<Locator> {
  await page.goto(route)
  const preview = page.locator('.demo [class*="_preview"]').first()
  await expect(preview).toBeVisible({ timeout: 20_000 })
  await page.addStyleTag({
    content: '.demo [class*="_preview"]{--demo-inset:16px!important}',
  })
  await page.waitForTimeout(500)
  return preview
}

/** Words outside their box, and anything wider than its column outside a scroll area, in a preview. */
export function problemsIn(preview: Locator): Promise<string[]> {
  return preview.evaluate((root) => {
    const name = (el: Element) =>
      `${el.tagName.toLowerCase()}.${[...el.classList].map((c) => c.replace(/^[A-Za-z0-9-]+_/, '')).join('.')} "${(el.textContent ?? '').trim().slice(0, 30)}"`
    // A logo lockup narrowed by its slot drops its wordmark onto a second line its height clips, by design (components/lockup.module.css):
    // a `lockup` class that clips (the Hero's `lockup` doesn't), whatever the build names it.
    const dropped = (el: Element) => {
      for (let p: Element | null = el; p && p !== root; p = p.parentElement)
        if ([...p.classList].some((c) => /(^|_)lockup$/.test(c)) && getComputedStyle(p).overflowX === 'clip') return true
      return false
    }
    const shown = (el: Element) =>
      el.checkVisibility({ visibilityProperty: true }) && getComputedStyle(el).clipPath !== 'inset(50%)' && el.getBoundingClientRect().width > 1 && !dropped(el)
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
      // Visually hidden words (a stacked table's header row, clipped to 1 px) are read, never seen.
      let hidden = false
      for (let el: Element | null = node.parentElement; el && el !== root; el = el.parentElement)
        if (getComputedStyle(el).clipPath === 'inset(50%)') hidden = true
      if (hidden) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const t = range.getBoundingClientRect()
      for (let el: Element | null = node.parentElement; el && el !== root; el = el.parentElement) {
        const s = getComputedStyle(el)
        if (scrolls(el) || s.textOverflow === 'ellipsis') break
        const drawn =
          /hidden|clip/.test(s.overflowX + s.overflowY) ||
          (s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0) ||
          s.backgroundColor !== 'rgba(0, 0, 0, 0)'
        if (!drawn) continue
        const b = el.getBoundingClientRect()
        if (t.right > b.right + 6 || t.left < b.left - 6 || t.bottom > b.bottom + 6 || t.top < b.top - 6) found.push(`words outside their box: ${name(el)}`)
        break
      }
    }
    return [...new Set(found)]
  })
}

/** Words that lie over a control of a toolbar they are no part of. */
export function wordsOverTools(root: Locator): Promise<string[]> {
  return root.evaluate((element) => {
    const tools = [...element.querySelectorAll('[role="toolbar"] button')].filter((tool) => tool.checkVisibility({ visibilityProperty: true }))
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    const found: string[] = []
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const around = node.parentElement
      if (!node.textContent!.trim() || !around || !around.checkVisibility({ visibilityProperty: true })) continue
      // Words that are only read out are nowhere to be seen.
      let hidden = false
      for (let one: Element | null = around; one && one !== element; one = one.parentElement) if (getComputedStyle(one).clipPath === 'inset(50%)') hidden = true
      if (hidden) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const words of range.getClientRects()) {
        for (const tool of tools.filter((one) => !one.contains(node))) {
          const box = tool.getBoundingClientRect()
          const [across, down] = [Math.min(words.right, box.right) - Math.max(words.left, box.left), Math.min(words.bottom, box.bottom) - Math.max(words.top, box.top)]
          if (across > 1 && down > 1) found.push(`“${node.textContent!.trim().slice(0, 30)}” over “${tool.textContent}”`)
        }
      }
    }
    return [...new Set(found)]
  })
}
