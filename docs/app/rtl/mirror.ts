import { expect, type BrowserContext, type Page } from '@playwright/test'

/*
 * Right to left, a page is the mirror image of the same page left to right.
 * `measure` reads everything a page lays out from its start edge (the left
 * one, or the right one under `dir="rtl"`), so the two directions read the
 * same numbers, and `expectMirrored` compares them.
 *
 * The words and figures stay English in both, so only the layout differs.
 * Inline runs are left out: English words in a right-to-left line keep their
 * own order, as they should. What is compared is the block that holds them,
 * and where its text starts. A map keeps its east and west, so its markers
 * and labels are left out too; its frame and controls mirror.
 */

/** One thing drawn, measured from the start edge: an element's box, its text, a generated part or a chart's mark. */
interface Part {
  /** Where it is in the tree: the same in both directions. */
  at: string
  name: string
  /** px from the page's start and top, and its size. */
  box: number[]
  /** Its sides as [start, end]: border widths, padding, and the radii at the top and the bottom. */
  sides: Record<string, [string, string]>
}

/** The glyphs and ornaments that point along the text: each is flipped. */
const DIRECTIONAL =
  'svg:is([class*="_directional"], [class*="_trail"], [class*="_ornamentTrail"], [class*="_sessionMarker"], [class*="_markerTerminal"], [class*="_glyph"][class*="_arrow"])'

/**
 * Turns every page of `context` right to left, its words and figures kept:
 * `<html dir="rtl">`, and a locale `ClientProvider` reads as right to left,
 * which Base UI's keys and popups and the charts follow.
 */
export async function turnRightToLeft(context: BrowserContext) {
  await context.addInitScript(() => {
    Object.defineProperty(Intl.Locale.prototype, 'getTextInfo', { value: () => ({ direction: 'rtl' }) })
    new MutationObserver((_, observer) => {
      if (!document.documentElement) return
      document.documentElement.dir = 'rtl'
      observer.disconnect()
    }).observe(document, { childList: true })
  })
}

/** Waits for the page to stop growing (code, charts and previews arrive after the load). */
async function settle(page: Page) {
  let last = -1
  let steady = 0
  while (steady < 3) {
    await page.waitForTimeout(100)
    const count = await page.evaluate(() => document.querySelectorAll('*').length)
    steady = count === last ? steady + 1 : 0
    last = count
  }
  await page.evaluate(() => document.fonts.ready)
}

/** Opens the site at `route`, with no scrollbar taking width, for `follow` to go on from. */
export async function start(page: Page, route: string) {
  await page.goto(route)
  await page.addStyleTag({ content: 'html{scrollbar-width:none !important;scrollbar-gutter:auto !important}' })
  await page.waitForFunction(() => 'next' in window)
}

/** Goes to `route` from the page open now, so it renders in the browser: the server's HTML is left to right whatever the browser says. */
export async function follow(page: Page, route: string) {
  await page.evaluate((to) => (window as unknown as { next: { router: { push: (to: string) => void } } }).next.router.push(to), route)
  await page.waitForURL(`**${route}`)
  await settle(page)
}

/** Everything laid out in the page, or in the first match of `within`, from the start edge of its own direction. */
export async function measure(page: Page, within = 'body'): Promise<Part[]> {
  return page.evaluate(([directional, within]) => {
    const root = document.querySelector(within)!
    const rtl = getComputedStyle(root).direction === 'rtl'
    const page = document.body.getBoundingClientRect()
    const parts: Part[] = []
    const box = (rect: DOMRect) => [rtl ? page.right - rect.right : rect.left - page.left, rect.top + window.scrollY, rect.width, rect.height]
    const pair = (left: string, right: string): [string, string] => (rtl ? [right, left] : [left, right])
    const sides = (style: CSSStyleDeclaration) => ({
      border: pair(style.borderLeftWidth, style.borderRightWidth),
      padding: pair(style.paddingLeft, style.paddingRight),
      top: pair(style.borderTopLeftRadius, style.borderTopRightRadius),
      bottom: pair(style.borderBottomLeftRadius, style.borderBottomRightRadius),
    })
    const name = (element: Element) => `${element.tagName.toLowerCase()}.${(element.getAttribute('class') ?? '').split(/\s+/).slice(0, 2).join('.')}`

    const visit = (element: Element, at: string) => {
      if (element.matches('script, style, template, next-route-announcer, #recharts_measurement_span, [style*="--map-x"]')) return
      const style = getComputedStyle(element)
      if (style.display === 'none') return
      const rect = element.getBoundingClientRect()
      // Words for assistive technology only, and the inputs behind a drawn control, are 1 px wherever they are.
      const shown = rect.width > 1 || rect.height > 1
      if (element.matches('svg')) {
        if (!style.display.startsWith('inline')) parts.push({ at, name: name(element), box: box(rect), sides: {} })
        if (element.matches(directional)) parts.push({ at: `${at}>`, name: `${name(element)} (flipped)`, box: [], sides: { flip: [String((style.scale === '-1 1') === rtl), ''] } })
        // A chart's marks and labels: the rest of the drawings are art, which keeps its own sides.
        if (element.matches('.recharts-surface')) {
          element.querySelectorAll('text, rect, circle, line, path').forEach((mark, index) => {
            const drawn = mark.getBoundingClientRect()
            if (mark.closest('defs, clipPath') || (drawn.width === 0 && drawn.height === 0)) return
            parts.push({ at: `${at}/mark ${index}`, name: `${mark.tagName} "${mark.textContent}"`, box: box(drawn), sides: {} })
          })
        }
        return
      }
      if (style.display !== 'inline' && shown) {
        parts.push({ at, name: name(element), box: box(rect), sides: sides(style) })
        // Where its text starts, as far as the element shows it. Its end may differ by a moved full stop.
        if ([...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) && !element.matches('textarea')) {
          const range = document.createRange()
          range.selectNodeContents(element)
          let words = range.getBoundingClientRect()
          // The bar at a highlight's end hangs out of a line it begins, and Latin words end one on the other side: the words themselves are measured.
          if (element.querySelector('mark')) {
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
            const rects: DOMRect[] = []
            while (walker.nextNode()) {
              if (walker.currentNode.parentElement!.closest('[data-fgd-aside]')) continue
              range.selectNodeContents(walker.currentNode)
              rects.push(...range.getClientRects())
            }
            const [left, top] = [Math.min(...rects.map((rect) => rect.left)), Math.min(...rects.map((rect) => rect.top))]
            words = new DOMRect(left, top, Math.max(...rects.map((rect) => rect.right)) - left, words.height)
          }
          const [start, top] = box(words)
          const clipped = style.overflowX !== 'visible' && element.scrollWidth > element.clientWidth
          parts.push({ at: `${at}"`, name: `${name(element)} "${element.textContent?.trim().slice(0, 30)}"`, box: clipped ? [] : [start, top], sides: {} })
        }
      }
      // A generated part placed by its offsets: a hit area, an edge, a rule.
      for (const pseudo of ['::before', '::after']) {
        const part = getComputedStyle(element, pseudo)
        if (part.content === 'none' || part.content === 'normal' || part.display === 'none' || !/absolute|fixed/.test(part.position)) continue
        const [x = '0'] = part.translate === 'none' ? [] : part.translate.split(' ')
        const shift = x.endsWith('%') ? (parseFloat(x) / 100) * parseFloat(part.width) : parseFloat(x)
        const start = rtl ? parseFloat(part.right) - shift : parseFloat(part.left) + shift
        // A hidden part's offsets stay as written (50%, auto): there is nothing to compare.
        if (Number.isFinite(start) && rect.width > 0) parts.push({ at: `${at}${pseudo}`, name: `${name(element)}${pseudo}`, box: [start, 0, parseFloat(part.width), parseFloat(part.height)], sides: sides(part) })
      }
      // Code keeps its direction, and all it holds its own. A chart's plot names its direction either way.
      if (element !== root && element.matches('[dir="ltr"]:not(:has(.recharts-surface))')) return
      ;[...element.children].forEach((child, index) => visit(child, `${at}/${index}`))
    }
    visit(root, '')
    return parts
  }, [DIRECTIONAL, within])
}

/**
 * The headings on the page whose lines would cross in Arabic: with the page
 * in that language, each text in the display face that is set solid.
 * Figures are left out, which no script sets taller, and text kept on one
 * line, which has no other to cross.
 */
export async function crampedInArabic(page: Page) {
  return page.evaluate(() => {
    const { lang } = document.documentElement
    document.documentElement.lang = 'ar'
    const cramped = [...document.querySelectorAll('body *')].flatMap((element) => {
      const words = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('')
      const style = getComputedStyle(element)
      if (!/\p{L}{2}/u.test(words) || !/Fraunces/.test(style.fontFamily) || style.whiteSpace === 'nowrap' || element.getClientRects().length === 0) return []
      const leading = parseFloat(style.lineHeight) / parseFloat(style.fontSize)
      return leading < 1.25 ? [`${element.tagName.toLowerCase()}.${element.getAttribute('class')} "${words.trim().slice(0, 30)}" at ${leading.toFixed(2)}`] : []
    })
    document.documentElement.lang = lang
    return cramped
  })
}

/** px a part may be off: the two directions round a half pixel to different sides, and a letter's own sides differ. */
const TOLERANCE = 1.5

/** Expects `rtl` to lay out every part where `ltr` does, from the other side. */
export function expectMirrored(ltr: Part[], rtl: Part[], label: string) {
  const twins = new Map(rtl.map((part) => [part.at, part]))
  const off: string[] = []
  const moved = new Set<string>()
  for (const part of ltr) {
    const twin = twins.get(part.at)
    if (!twin) {
      off.push(`${part.name}: missing`)
      continue
    }
    const parent = part.at.slice(0, part.at.lastIndexOf('/'))
    const boxOff = part.box.some((value, index) => !(Math.abs(value - twin.box[index]) <= TOLERANCE))
    if (boxOff) {
      moved.add(part.at)
      // Once for a subtree: what moved with its parent is its parent's doing.
      if (!moved.has(parent)) off.push(`${part.name}: at [${part.box.map(Math.round)}], right to left at [${twin.box.map(Math.round)}]`)
    }
    for (const [side, values] of Object.entries(part.sides)) {
      if (values.some((value, index) => value !== twin.sides[side][index] && !(Math.abs(parseFloat(value) - parseFloat(twin.sides[side][index])) <= TOLERANCE))) {
        off.push(`${part.name}: ${side} [start, end] is [${values}], right to left [${twin.sides[side]}]`)
      }
    }
  }
  expect.soft(off, label).toEqual([])
}
