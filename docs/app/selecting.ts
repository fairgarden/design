import type { Page } from '@playwright/test'

/*
 * Selecting words for the tests of what is done with them: by a real mouse,
 * from the first of some words to the last of others, as somebody would.
 */

interface Point {
  x: number
  y: number
}

/** Where some words begin and end on the page, in a text of an Annotated Text. */
export function wordsAt(page: Page, words: string): Promise<{ start: Point; end: Point }> {
  return page.evaluate((wanted) => {
    for (const paragraph of document.querySelectorAll('[data-fgd-paragraph]')) {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT)
      const pieces: { node: Text; from: number }[] = []
      let seen = ''
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        if (node.parentElement!.closest('[data-fgd-aside]')) continue
        pieces.push({ node, from: seen.length })
        seen += node.data
      }
      const at = seen.indexOf(wanted)
      if (at < 0) continue
      // A letter's own box, by where it is in the paragraph.
      const letter = (index: number) => {
        const piece = pieces.findLast(({ from }) => from <= index)!
        const range = document.createRange()
        range.setStart(piece.node, index - piece.from)
        range.setEnd(piece.node, index - piece.from + 1)
        const rects = range.getClientRects()
        return rects[rects.length - 1]
      }
      const [first, last] = [letter(at), letter(at + wanted.length - 1)]
      return {
        start: { x: first.left + 1, y: first.top + first.height / 2 },
        end: { x: last.right - 1, y: last.top + last.height / 2 },
      }
    }
    throw new Error(`No text on the page has “${wanted}”`)
  }, words)
}

/** Drags over the page from the first of some words to the end of others, or the other way. The button stays down with `hold`. */
export async function selectWords(page: Page, from: string, to = from, { backwards = false, hold = false } = {}) {
  const [one, other] = await Promise.all([wordsAt(page, from), wordsAt(page, to)])
  const [begin, end] = backwards ? [other.end, one.start] : [one.start, other.end]
  await page.mouse.move(begin.x, begin.y)
  await page.mouse.down()
  await page.mouse.move((begin.x + end.x) / 2, (begin.y + end.y) / 2, { steps: 4 })
  await page.mouse.move(end.x, end.y, { steps: 4 })
  if (!hold) await page.mouse.up()
}

/** Selects words as a phone does, with no pointer to follow: the handles are the phone's own. */
export async function selectByTouch(page: Page, words: string) {
  await page.evaluate((wanted) => {
    for (const paragraph of document.querySelectorAll('[data-fgd-paragraph]')) {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode as Text
        const at = node.data.indexOf(wanted)
        if (at < 0) continue
        document.getSelection()!.setBaseAndExtent(node, at, node, at + wanted.length)
        return
      }
    }
    throw new Error(`No text on the page has “${wanted}”`)
  }, words)
}

/** Makes a page take the browser for Chrome on Android, whose Touch to Search it keeps clear of. Before the page is opened. */
export async function asChromeOnAndroid(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'userAgentData', {
      configurable: true,
      get: () => ({ platform: 'Android', mobile: true, brands: [{ brand: 'Chromium', version: '143' }, { brand: 'Google Chrome', version: '143' }] }),
    })
  })
}

/** How tall Touch to Search is at its tallest. */
export const TOUCH_TO_SEARCH = 110
