import { test, expect, type Page } from '@playwright/test'
import { component, openParity } from './pages'

/*
 * Rhythm: where a composite component's parts sit against each other, which
 * the parity checks (expectParity.ts), each on one target, don't see. For
 * every case it finds the listed texts (a text node each, matched exactly)
 * on the component's parity page and in its email, and compares how far
 * each sits below the first, and with `x` how far across (but for a text
 * given as `{ text, x: false }`), at the email's two widths. A pixel's
 * difference is allowed: the email restates the web's gaps and trims in
 * fractional px, which the two sides snap differently.
 */
export type Rhythm = Record<string, { texts: (string | { text: string; x: false })[]; x?: boolean }>

/**
 * Where each listed text of each case sits (a text node matched exactly,
 * trimmed), relative to the case's first listed text; `null` where a text
 * isn't found.
 */
async function positions(page: Page, texts: Record<string, string[]>) {
  return page.evaluate((all) => {
    const result: Record<string, ({ x: number; y: number } | null)[]> = {}
    for (const [id, list] of Object.entries(all)) {
      const block = document.querySelector(`[data-case="${id}"]`)
      const found = list.map((text) => {
        if (!block) return null
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (node.textContent?.trim() !== text) continue
          const range = document.createRange()
          range.selectNodeContents(node)
          const rect = range.getBoundingClientRect()
          return { x: rect.x, y: rect.y }
        }
        return null
      })
      const first = found[0]
      result[id] = found.map((at) => (at && first ? { x: at.x - first.x, y: at.y - first.y } : null))
    }
    return result
  }, texts)
}

/** Defines the rhythm tests of the component whose `test.ts` is `file`. */
export function describeRhythm(file: string, rhythm: Rhythm) {
  for (const width of [600, 360]) {
    test(`${component(file)} keeps its web twin's rhythm at ${width}px`, async ({ browser, baseURL }) => {
      test.setTimeout(5 * 60 * 1000)
      const { web, email, close } = await openParity(browser, baseURL, file, { width, colorScheme: 'light' })
      const texts = Object.fromEntries(Object.entries(rhythm).map(([id, { texts }]) => [id, texts.map((text) => (typeof text === 'string' ? text : text.text))]))
      const [onWeb, inEmail] = [await positions(web, texts), await positions(email, texts)]
      for (const [id, { texts: entries, x }] of Object.entries(rhythm)) {
        entries.forEach((entry, index) => {
          const text = typeof entry === 'string' ? entry : entry.text
          const [webAt, emailAt] = [onWeb[id][index], inEmail[id][index]]
          expect.soft(webAt, `${id}: "${text}" on the web`).not.toBeNull()
          expect.soft(emailAt, `${id}: "${text}" in the email`).not.toBeNull()
          if (!webAt || !emailAt) return
          expect.soft(Math.abs(emailAt.y - webAt.y), `${id}: "${text}" y`).toBeLessThanOrEqual(1)
          if (x && typeof entry === 'string') expect.soft(Math.abs(emailAt.x - webAt.x), `${id}: "${text}" x`).toBeLessThanOrEqual(1)
        })
      }
      await close()
    })
  }
}
