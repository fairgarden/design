import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'

/*
 * OpenGraph images: one demo's preview surface, framed as a 1200 × 630 image.
 *
 * Call it from a test tagged `@og` in a demo's `test.ts`, with nothing set up:
 *
 *   import { expectOpenGraph } from '../../../../og'
 *
 *   test('variants makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
 *     await expectOpenGraph(page)
 *   })
 *
 * The image is served by the site: the `og` project (playwright.config.ts)
 * writes it into `public/` at the demo's route, so the Button's variants demo
 * makes `public/actions/button/demos/variants.png`, served at
 * `/actions/button/demos/variants.png` (in Git LFS, through `.gitattributes`).
 * The page names that URL first in `openGraph.images` of its `metadata`
 * export, at the end of its page.mdx:
 *
 *   export const metadata = {
 *     openGraph: {
 *       images: [{ url: '/actions/button/demos/variants.png', alt: 'Button: variants and sizes' }],
 *     },
 *   };
 *
 * which makes it the page's OpenGraph image and, through `pnpm validate`
 * (`syncPageIndex`), its picture on the section index's card (`PagesIndex`).
 * One demo per page makes the page's image. Write and compare them with
 * `pnpm test:og:update` and `pnpm test:og` (the Playwright image's browser;
 * elsewhere the comparison is skipped, but the guards below still run).
 *
 * The helper owns the page's presentation, so the calling test needs no
 * `test.use`: it sets a 1200 × 630 viewport, light mode and reduced motion
 * on the page itself (`setViewportSize`, `emulateMedia`) before it opens the
 * demo. A file's `test.use` for its other screenshots never leaks in, and
 * every image is framed the same way.
 *
 * Framing. The preview element is lifted out of the docs page with one
 * injected style scoped to it (a `data-og` attribute the helper adds): fixed
 * at the viewport's corner, above the docs chrome and the code panel, with
 * its own ground and the demo's scope intact. The capture is that element.
 * Its content lays out in a column `width` wide (default 1072: the image
 * less 64 px of padding each side), centred on both axes. The whole surface
 * is then scaled with `transform: scale()` so the content sits inside the
 * padding: down for a demo too tall or wide, up to `maxScale` for a small
 * one. Transform never reflows the demo, so the layout the guards measure is
 * the one that is drawn. For a tall demo whose content reflows with width
 * (a card grid), a wider `width` gives it more columns and a better shape.
 *
 * Popups (`portals: true`). Popovers, menus, tooltips, dialogs, selects and
 * toasts render in portals on `<body>`, outside the preview. In this mode
 * the frame sits under them instead of over everything: the docs chrome is
 * hidden (`visibility: hidden` on the preview's ancestors and everything
 * beside them; what the page portals to `<body>` stays visible), the demo is
 * drawn at true size (a popup is never scaled, so its trigger is not either),
 * and `prepare` runs after framing, so the popup positions against its
 * trigger where the image draws it. The helper then reloads once and frames
 * again with the demo shifted so trigger and popup sit centred together, and
 * runs `prepare` again: keep it free of assumptions about earlier runs. A
 * layer that covers the whole image (a backdrop) is skipped by the guards;
 * a surface fixed to the viewport's edge across its full width or height (a
 * toast bar, a drawer), or one matching `docked`, may touch that edge but
 * must be drawn whole. The capture is still the preview's box, which the
 * popups are drawn over.
 *
 * Guards, since nobody looks at these images: the page's metadata names the
 * image (its `og:image` is the URL above), the surface is 1200 × 630
 * (±1), nothing from the docs page is drawn over it, it has no scroll
 * overflow, and every visible descendant (and, with `portals`, every visible
 * popup element) stays at least 32 px inside its edges. Elements matching
 * `bleed` (decoration the demo runs to the edge on purpose) are skipped;
 * their descendants are still checked. Patterns are pseudo-elements and are
 * never measured.
 */

/** The OpenGraph image size. */
export const OG_WIDTH = 1200
export const OG_HEIGHT = 630
/** Padding the helper fits the content inside. */
const PADDING = 64
/** The margin the guard holds every visible descendant to. */
const MIN_MARGIN = 32

export type OpenGraphOptions = {
  /** The demo to frame. Default: the first `.demo` on the page. */
  demo?: Locator
  /**
   * The route to open. Default: the calling test file's standalone demo route. The image is
   * named after that route whatever is opened.
   */
  route?: string
  /**
   * Puts the demo in the state to show. Runs once the demo is ready, before framing; with
   * `portals`, after framing, and twice (once per framing pass, each on a freshly loaded page).
   */
  prepare?: (context: { page: Page; demo: Locator; preview: Locator }) => Promise<void>
  /** CSS selector for elements the demo deliberately bleeds past the margin. Their descendants are still checked. */
  bleed?: string
  /** The content column's layout width in CSS px, before scaling. Default: 1072. */
  width?: number
  /** The largest scale for a small demo. Default: 1.5; 1 keeps true size. Ignored with `portals`. */
  maxScale?: number
  /**
   * Draws what the demo portals to `<body>` (popovers, menus, tooltips, dialogs, selects, toasts)
   * over the frame, positioned against its trigger; `prepare` opens it. See the comment at the top.
   */
  portals?: boolean
  /**
   * With `portals`: CSS selector for surfaces docked to the viewport's edge on purpose that the
   * helper does not recognise by itself. They and everything in them may touch the image's edge,
   * but must be drawn whole.
   */
  docked?: string
}

/** The standalone demo route of the calling test file (route groups such as `(lib)` are not in the URL). */
function demoRoute() {
  const info = test.info()
  const relative = path.relative(info.project.testDir, path.dirname(info.file))
  return `/${relative
    .split(path.sep)
    .filter((segment) => !/^\(.+\)$/.test(segment))
    .join('/')}`
}

/**
 * Where the calling test file's OpenGraph image is served: its demo route as a PNG, which the
 * `og` project writes into `public/`. Its page names this URL in `openGraph.images`.
 */
export function openGraphImageUrl() {
  return `${demoRoute()}.png`
}

/** Checks that the demo's page names `url` as its OpenGraph image, which is also its index card's picture. */
async function expectPageNamesImage(page: Page, url: string) {
  const pageRoute = demoRoute().replace(/\/demos\/[^/]+$/, '')
  const response = await page.request.get(pageRoute)
  expect(response.ok(), `${pageRoute} loads`).toBe(true)
  // Next resolves the relative URL against its metadataBase, so only the path is compared.
  const content = (await response.text()).match(/<meta property="og:image" content="([^"]*)"/)?.[1]
  expect(
    content ? new URL(content, 'http://localhost').pathname : null,
    `${pageRoute} names ${url} first in openGraph.images of its metadata export (see the comment at the top of og.ts)`,
  ).toBe(url)
}

type Offset = { x: number; y: number }

/**
 * The frame's style: the preview as a fixed 1200 × 630 surface, scaled by `scale`. With
 * `portals`, it sits under the page's portals, the docs chrome is hidden and the demo's
 * content is shifted by `offset`.
 */
function frameStyle(scale: number, width: number, portals = false, offset: Offset = { x: 0, y: 0 }) {
  const px = (value: number) => `${Math.round(value * 1000) / 1000}px`
  const canvasWidth = OG_WIDTH / scale
  const canvasHeight = OG_HEIGHT / scale
  const inset = PADDING / scale
  // The content column keeps its layout width while the demo is scaled down; scaled up, it
  // narrows to the padded image so the margins hold.
  const column = Math.min(width, (OG_WIDTH - 2 * PADDING) / scale)
  const paddingInline = Math.max(inset, (canvasWidth - column) / 2)
  const frame = `
    [data-og] {
      --demo-inset: ${px(inset)};
      position: fixed !important;
      inset: 0 auto auto 0 !important;
      z-index: ${portals ? 'auto' : '2147483647'} !important;
      box-sizing: border-box !important;
      inline-size: ${px(canvasWidth)} !important;
      block-size: ${px(canvasHeight)} !important;
      min-inline-size: 0 !important;
      min-block-size: 0 !important;
      max-inline-size: none !important;
      max-block-size: none !important;
      margin: 0 !important;
      padding: ${px(inset)} ${px(paddingInline)} !important;
      border: 0 !important;
      border-radius: 0 !important;
      justify-content: center !important;
      align-content: center !important;
      align-items: center !important;
      overflow: clip !important;
      transform: scale(${scale}) !important;
      transform-origin: 0 0 !important;
    }
  `
  if (!portals) return frame
  // The page's reserved scrollbar gutter would narrow the viewport a docked popup spans.
  return `${frame}
    html { scrollbar-gutter: auto !important; overflow: hidden !important; }
    [data-og-path] { visibility: hidden !important; }
    [data-og-hide], [data-og-hide] * { visibility: hidden !important; }
    [data-og] { visibility: visible !important; }
    ${offset.x || offset.y ? `[data-og] > * { translate: ${px(offset.x)} ${px(offset.y)} !important; }` : ''}
  `
}

type Rect = { left: number; top: number; right: number; bottom: number }
type Inspection = {
  box: { width: number; height: number }
  /** The preview's visible content's extents, relative to the box. */
  extents: Rect | null
  /** With `portals`: the visible popups' extents, relative to the box (backdrops left out). */
  portalExtents: Rect | null
  /** Visible elements closer than the margin to an edge, relative to the box. */
  offenders: { element: string; rect: Rect }[]
  scroll: { scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number }
  /** Elements outside the preview (and its popups) drawn over one of its sample points. */
  covered: string[]
  /** Width and height a page scrollbar takes from the viewport. */
  scrollbar: { width: number; height: number }
}

type InspectOptions = { bleed: string | null; docked: string | null; margin: number; portals: boolean }

/** Measures the framed preview (and, with `portals`, what the page portals to `<body>`). Runs in the browser. */
function inspect(preview: Element, { bleed, docked, margin, portals }: InspectOptions): Inspection {
  const box = preview.getBoundingClientRect()
  const tolerance = 0.5
  const round = (value: number) => Math.round(value * 10) / 10
  const describe = (element: Element) => {
    const className = typeof element.className === 'string' ? element.className : element.getAttribute('class') ?? ''
    const text = (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40)
    return `<${element.tagName.toLowerCase()}${className ? ` class="${className.slice(0, 60)}"` : ''}>${text ? ` “${text}”` : ''}`
  }
  // SVG parts that are referenced, not drawn where they sit.
  const unrendered = 'defs, clipPath, mask, symbol, pattern, marker, linearGradient, radialGradient, filter, title, desc, metadata'
  const offenders: Inspection['offenders'] = []
  // What the page draws in <body> beside the docs frame: Base UI portals, the site's toast bar.
  const skipped = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE', 'NOSCRIPT'])
  const portalRoots = portals
    ? [...document.body.children].filter((child) => !child.contains(preview) && !skipped.has(child.tagName))
    : []

  // A surface fixed to the viewport across its full width or height, but not both: a toast bar, a drawer.
  const dockedCache = new Map<Element, boolean>()
  const isDocked = (element: Element, root: Element | null): boolean => {
    if (docked && element.closest(docked)) return true
    if (!root) return false
    let result = dockedCache.get(element)
    if (result === undefined) {
      const style = getComputedStyle(element)
      const rect = element.getBoundingClientRect()
      const fullWidth = rect.left <= box.left + tolerance && rect.right >= box.right - tolerance
      const fullHeight = rect.top <= box.top + tolerance && rect.bottom >= box.bottom - tolerance
      result =
        (style.position === 'fixed' && fullWidth !== fullHeight) ||
        (element !== root && !!element.parentElement && isDocked(element.parentElement, root))
      dockedCache.set(element, result)
    }
    return result
  }

  /** Walks one tree: `stop` is where clipping ancestors stop; `root` is set for a portal. */
  const measure = (elements: Iterable<Element>, stop: Element, root: Element | null) => {
    let extents: Rect | null = null
    for (const element of elements) {
      if (element.closest(unrendered)) continue
      if (bleed && element.matches(bleed)) continue
      if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      const style = getComputedStyle(element)
      // Visually hidden text (the `clip` or `clip-path: inset(50%)` pattern) draws nothing.
      if (style.clip !== 'auto' || /inset\(50%/.test(style.clipPath)) continue
      const own = element.getBoundingClientRect()
      if (own.width === 0 || own.height === 0 || (own.width <= 1 && own.height <= 1)) continue

      // What shows of it: its box, clipped by each clipping ancestor up to `stop`.
      const rect = { left: own.left, top: own.top, right: own.right, bottom: own.bottom }
      for (let ancestor = element.parentElement; ancestor && ancestor !== stop; ancestor = ancestor.parentElement) {
        const clipping = getComputedStyle(ancestor)
        const clipX = clipping.overflowX !== 'visible'
        const clipY = clipping.overflowY !== 'visible'
        if (!clipX && !clipY) continue
        const bounds = ancestor.getBoundingClientRect()
        if (clipX) {
          rect.left = Math.max(rect.left, bounds.left)
          rect.right = Math.min(rect.right, bounds.right)
        }
        if (clipY) {
          rect.top = Math.max(rect.top, bounds.top)
          rect.bottom = Math.min(rect.bottom, bounds.bottom)
        }
      }
      // Fully clipped, or clipped to a visually hidden 1 px box (a live region's text).
      const visibleWidth = rect.right - rect.left
      const visibleHeight = rect.bottom - rect.top
      if (visibleWidth < 0.5 || visibleHeight < 0.5 || (visibleWidth <= 1 && visibleHeight <= 1)) continue

      const relative = {
        left: rect.left - box.left,
        top: rect.top - box.top,
        right: rect.right - box.left,
        bottom: rect.bottom - box.top,
      }
      // A popup layer over the whole image (a backdrop, a full-viewport positioner); its contents are checked.
      if (
        root &&
        relative.left <= tolerance &&
        relative.top <= tolerance &&
        relative.right >= box.width - tolerance &&
        relative.bottom >= box.height - tolerance
      ) {
        continue
      }
      extents = extents
        ? {
            left: Math.min(extents.left, relative.left),
            top: Math.min(extents.top, relative.top),
            right: Math.max(extents.right, relative.right),
            bottom: Math.max(extents.bottom, relative.bottom),
          }
        : relative
      const edge = isDocked(element, root) ? 0 : margin
      if (
        relative.left < edge - tolerance ||
        relative.top < edge - tolerance ||
        relative.right > box.width - edge + tolerance ||
        relative.bottom > box.height - edge + tolerance
      ) {
        offenders.push({
          element: describe(element),
          rect: {
            left: round(relative.left),
            top: round(relative.top),
            right: round(relative.right),
            bottom: round(relative.bottom),
          },
        })
      }
    }
    return extents
  }

  const extents = measure(preview.querySelectorAll('*'), preview, null)
  let portalExtents: Rect | null = null
  for (const root of portalRoots) {
    const found = measure([root, ...root.querySelectorAll('*')], document.body, root)
    if (!found) continue
    portalExtents = portalExtents
      ? {
          left: Math.min(portalExtents.left, found.left),
          top: Math.min(portalExtents.top, found.top),
          right: Math.max(portalExtents.right, found.right),
          bottom: Math.max(portalExtents.bottom, found.bottom),
        }
      : found
  }

  // Nothing from the docs page drawn over the surface: its corners and centre hit the preview
  // (or, with `portals`, a popup).
  const covered: string[] = []
  const points = [
    [2, 2],
    [box.width - 3, 2],
    [2, box.height - 3],
    [box.width - 3, box.height - 3],
    [box.width / 2, box.height / 2],
  ]
  for (const [x, y] of points) {
    const hit = document.elementFromPoint(box.left + x, box.top + y)
    if (hit && !preview.contains(hit) && !portalRoots.some((root) => root.contains(hit))) {
      covered.push(`${describe(hit)} at ${Math.round(x)},${Math.round(y)}`)
    }
  }

  return {
    box: { width: box.width, height: box.height },
    extents,
    portalExtents,
    offenders,
    scroll: {
      scrollWidth: preview.scrollWidth,
      clientWidth: preview.clientWidth,
      scrollHeight: preview.scrollHeight,
      clientHeight: preview.clientHeight,
    },
    covered,
    // With `portals`, the root's own box: a reserved gutter narrows what a popup fixed to the viewport spans.
    scrollbar: portals
      ? {
          width: window.innerWidth - document.documentElement.getBoundingClientRect().width,
          height: window.innerHeight - Math.min(window.innerHeight, document.documentElement.getBoundingClientRect().height),
        }
      : {
          width: window.innerWidth - document.documentElement.clientWidth,
          height: window.innerHeight - document.documentElement.clientHeight,
        },
  }
}

/**
 * Waits for the preview's layout to stop changing (a chart re-measures after a resize). With
 * `portals`, also what the page portals to `<body>`, and finite animations (a popup opening).
 */
async function settle(preview: Locator, portals = false) {
  await preview.evaluate(async (element, portals) => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const watched = () => {
      const nodes = [...element.querySelectorAll('*')]
      if (portals) {
        for (const child of document.body.children) {
          if (!child.contains(element)) nodes.push(child, ...child.querySelectorAll('*'))
        }
      }
      return nodes
    }
    const snapshot = () =>
      watched()
        .slice(0, 2000)
        .map((node) => {
          const rect = node.getBoundingClientRect()
          return `${Math.round(rect.left)},${Math.round(rect.top)},${Math.round(rect.width)},${Math.round(rect.height)}`
        })
        .join(';')
    if (portals) {
      const running = document
        .getAnimations()
        .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined))
      await Promise.race([Promise.all(running), new Promise((resolve) => setTimeout(resolve, 2000))])
    }
    let previous = ''
    for (let attempt = 0; attempt < 30; attempt += 1) {
      await frame()
      const current = snapshot()
      if (current === previous) break
      previous = current
    }
    // Images decode before they are measured or drawn (bounded, so a broken one cannot hang).
    const images = watched()
      .filter((node): node is HTMLImageElement => node instanceof HTMLImageElement)
      .map((image) => image.decode().catch(() => undefined))
    await Promise.race([Promise.all(images), new Promise((resolve) => setTimeout(resolve, 5000))])
    await document.fonts.ready
  }, portals)
}

/** Opens the demo at the image's size, light and without motion, and waits until it is ready. */
async function openDemo(page: Page, route: string, chosen: Locator | undefined) {
  await page.setViewportSize({ width: OG_WIDTH, height: OG_HEIGHT })
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
  await page.goto(route)

  const demo = chosen ?? page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The code's file tabs are disabled until then, so wait for them before interacting
  // (tabs inside the preview are the demo's own, and may be disabled on purpose).
  await expect(
    demo.locator('[role="tab"]:is([aria-disabled="true"], [disabled]):not([class*="__preview"] *)'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({
    timeout: 30000,
  })
  // The Demo's preview surface (a CSS Module class, whose local name is stable across builds).
  const preview = demo.locator('[class*="__preview"]').first()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
  return { demo, preview }
}

/**
 * Marks the preview for the frame's style and adds that style. With `portals`, also marks the
 * preview's ancestors and everything beside them (the docs chrome) to be hidden.
 */
async function frame(page: Page, preview: Locator, style: string, portals: boolean) {
  await preview.evaluate((element, portals) => {
    element.setAttribute('data-og', '')
    if (!portals) return
    for (let node = element; node.parentElement && node.parentElement !== document.body; node = node.parentElement) {
      const parent = node.parentElement
      parent.setAttribute('data-og-path', '')
      for (const sibling of parent.children) if (sibling !== node) sibling.setAttribute('data-og-hide', '')
    }
  }, portals)
  return page.addStyleTag({ content: style })
}

/**
 * Frames a demo's preview as a 1200 × 630 OpenGraph image, checks its composition and that
 * its page names it, and compares it with `public/<demo route>.png`. Call from a test tagged
 * `@og`; it opens the demo itself. Resolves with the scale the demo was drawn at and the drawn
 * content's size in image px (with `portals`, trigger and popup together). See the comment
 * at the top of this file.
 */
export async function expectOpenGraph(
  page: Page,
  options: OpenGraphOptions = {},
): Promise<{ scale: number; content: { width: number; height: number } }> {
  const {
    route = demoRoute(),
    prepare,
    bleed,
    docked,
    portals = false,
    width = OG_WIDTH - 2 * PADDING,
    maxScale = 1.5,
  } = options
  expect(
    test.info().tags,
    'an OpenGraph test is tagged @og, so it runs in the `og` project, which writes its image into public/',
  ).toContain('@og')
  const url = openGraphImageUrl()
  await expectPageNamesImage(page, url)

  let scale = 1
  let preview: Locator
  let inspection: Inspection
  const measure = async () => {
    await settle(preview, portals)
    return preview.evaluate(inspect, { bleed: bleed ?? null, docked: docked ?? null, margin: MIN_MARGIN, portals })
  }

  if (!portals) {
    const opened = await openDemo(page, route, options.demo)
    preview = opened.preview
    if (prepare) await prepare({ page, ...opened })

    // Frame at true size, measure the content, then scale it to fit the padding. The content keeps
    // its layout as the scale changes, so this settles in a step or two; the loop allows a demo
    // whose centring shifts once it fits.
    const style = await frame(page, preview, frameStyle(1, width), false)
    inspection = await measure()
    for (let step = 0; step < 4 && inspection.extents; step += 1) {
      const { left, top, right, bottom } = inspection.extents
      const halfWidth = Math.max(OG_WIDTH / 2 - left, right - OG_WIDTH / 2)
      const halfHeight = Math.max(OG_HEIGHT / 2 - top, bottom - OG_HEIGHT / 2)
      const fit = Math.min((OG_WIDTH / 2 - PADDING) / halfWidth, (OG_HEIGHT / 2 - PADDING) / halfHeight)
      const next = Math.min(maxScale, scale * fit)
      if (Math.abs(next - scale) / scale < 0.005) break
      scale = next
      await style.evaluate((node, css) => {
        node.textContent = css
      }, frameStyle(scale, width))
      inspection = await measure()
    }
  } else {
    // Frame at true size under the portals, open the popup, then reload and frame again with the
    // demo shifted so that trigger and popup are centred together (a popup placed against the
    // viewport, such as a dialog or a toast bar, stays where it is).
    let offset: Offset = { x: 0, y: 0 }
    for (let pass = 0; ; pass += 1) {
      const opened = await openDemo(page, route, options.demo)
      preview = opened.preview
      await frame(page, preview, frameStyle(1, width, true, offset), true)
      if (prepare) await prepare({ page, ...opened })
      inspection = await measure()
      expect(
        inspection.portalExtents,
        'the popup shows: with `portals`, `prepare` opens something the demo portals to <body>',
      ).not.toBeNull()
      if (pass > 0 || !inspection.extents) break
      const content = inspection.extents
      const popup = inspection.portalExtents!
      const union = {
        left: Math.min(content.left, popup.left),
        top: Math.min(content.top, popup.top),
        right: Math.max(content.right, popup.right),
        bottom: Math.max(content.bottom, popup.bottom),
      }
      // The shift that centres the union, kept to what leaves the demo's content inside the padding.
      const shift = (centre: number, low: number, high: number, size: number) => {
        const wanted = size / 2 - centre
        const min = PADDING - low
        const max = size - PADDING - high
        return min > max ? 0 : Math.round(Math.min(max, Math.max(min, wanted)))
      }
      const delta = {
        x: shift((union.left + union.right) / 2, content.left, content.right, OG_WIDTH),
        y: shift((union.top + union.bottom) / 2, content.top, content.bottom, OG_HEIGHT),
      }
      if (Math.abs(delta.x) < 4 && Math.abs(delta.y) < 4) break
      offset = { x: offset.x + delta.x, y: offset.y + delta.y }
    }
  }

  // Composition guards.
  const { box, offenders, scroll, covered, scrollbar } = inspection
  expect(Math.abs(box.width - OG_WIDTH), `the image is ${OG_WIDTH} px wide, not ${box.width}`).toBeLessThanOrEqual(1)
  expect(Math.abs(box.height - OG_HEIGHT), `the image is ${OG_HEIGHT} px tall, not ${box.height}`).toBeLessThanOrEqual(1)
  // With `portals` the open popup is the subject and was required above; a demo may hide its own
  // trigger while its popup is open (the Search Dialog does), leaving the preview itself empty.
  if (!portals) expect(inspection.extents, 'the preview shows something').not.toBeNull()
  expect(scrollbar, 'no page scrollbar covers the image').toEqual({ width: 0, height: 0 })
  expect(covered, 'nothing from the docs page is drawn over the image').toEqual([])
  expect(scroll.scrollWidth, 'the preview has no horizontal scroll overflow').toBeLessThanOrEqual(scroll.clientWidth + 1)
  expect(scroll.scrollHeight, 'the preview has no vertical scroll overflow').toBeLessThanOrEqual(scroll.clientHeight + 1)
  expect(
    offenders,
    `every visible element stays ${MIN_MARGIN} px inside the image (scale ${scale.toFixed(3)}); pass \`bleed\` for decoration that runs to the edge on purpose`,
  ).toEqual([])

  // The scale and the drawn content's size show in the report, so a demo drawn much smaller or
  // larger than life, or lost in its ground, is easy to find without opening the image.
  const drawn = [inspection.extents, inspection.portalExtents].filter((rect): rect is Rect => rect !== null)
  const content = {
    width: Math.round(Math.max(...drawn.map((rect) => rect.right)) - Math.min(...drawn.map((rect) => rect.left))),
    height: Math.round(Math.max(...drawn.map((rect) => rect.bottom)) - Math.min(...drawn.map((rect) => rect.top))),
  }
  test.info().annotations.push({
    type: 'og',
    description: `${url}: scale ${scale.toFixed(3)}, content ${content.width} × ${content.height} px`,
  })
  // Path segments, not a file name: the `og` project's template puts them under `public/`.
  await expect(preview).toHaveScreenshot(url.slice(1).split('/'))
  return { scale, content }
}
