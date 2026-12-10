import { test, expect, type Page } from '@playwright/test'
import { component, openParity, viewports } from './pages'
import type { ParityCases } from './parity'

/*
 * A layout check beside expectParity.ts, for composed components (Card,
 * Quote) whose parts the targets can't all reach: inside each case's
 * `data-testid` block it compares every edge drawn (a face's, a ring, a
 * rule), in document order, and where every text sits, relative to the
 * block, within half a pixel. Call it from a component's `test.ts`:
 *
 *   describeLayout(import.meta.filename, cases)
 */


type Layout = Awaited<ReturnType<typeof measure>>

async function measure(page: Page, id: string) {
  return page.locator(`[data-case="${id}"] [data-testid]`).first().evaluate((root) => {
    const base = root.getBoundingClientRect()
    const sides = ['top', 'right', 'bottom', 'left'] as const
    const edges = [root, ...root.querySelectorAll('*')].flatMap((node) => {
      const style = getComputedStyle(node)
      const drawn = sides.map((side) => style.getPropertyValue(`border-${side}-width`) !== '0px')
      if (!drawn.some(Boolean)) return []
      const rect = node.getBoundingClientRect()
      // A radius at least half the box is round, however it is written (50%, --radius-round);
      // a conditional radius (clamp()) is the full radius, since no case is full-bleed.
      const radius = style.borderTopLeftRadius.replace(/^clamp\(0px, .+, (\S+)\)$/, '$1')
      const round = radius.endsWith('%') ? parseFloat(radius) >= 50 : parseFloat(radius) >= Math.min(rect.width, rect.height) / 2
      return [
        {
          sides: sides.map((side, index) =>
            drawn[index]
              ? [style.getPropertyValue(`border-${side}-width`), style.getPropertyValue(`border-${side}-style`), style.getPropertyValue(`border-${side}-color`)].join(' ')
              : 'none'
          ),
          radius: round ? 'round' : radius,
        },
      ]
    })
    const texts: { text: string; x: number; y: number }[] = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim()
      if (!text) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      const rect = range.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) continue
      texts.push({ text, x: rect.x - base.x, y: rect.y - base.y })
    }
    return { edges, texts }
  })
}

function compare(email: Layout, web: Layout, id: string) {
  expect.soft(email.edges, `${id}: edges`).toEqual(web.edges)
  expect.soft(email.texts.map((text) => text.text), `${id}: texts`).toEqual(web.texts.map((text) => text.text))
  web.texts.forEach((text, index) => {
    const twin = email.texts[index]
    if (!twin || twin.text !== text.text) return
    for (const axis of ['x', 'y'] as const) {
      expect.soft(Math.abs(twin[axis] - text[axis]), `${id}: "${text.text.slice(0, 24)}" ${axis}`).toBeLessThanOrEqual(0.5)
    }
  })
}

/** Defines the layout tests of the component whose `test.ts` is `file`, over its `cases`. */
export function describeLayout(file: string, cases: ParityCases) {
  for (const viewport of viewports) {
    test(`${component(file)} lays out as its web twin at ${viewport.width}px in ${viewport.colorScheme} mode`, async ({ browser, baseURL }) => {
      test.setTimeout(5 * 60 * 1000)
      const { web, email, close } = await openParity(browser, baseURL, file, viewport)
      for (const id of Object.keys(cases)) compare(await measure(email, id), await measure(web, id), id)
      await close()
    })
  }
}
