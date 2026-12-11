import { test, expect } from '@playwright/test'

/*
 * What a composed email may weigh (./Newsletter.tsx). Gmail clips a message
 * past 102 KB of HTML behind "View entire message", which hides the footer
 * (the unsubscribe and the postal address), so a newsletter must stay under
 * it, with what the sending service adds: its click tracking rewrites every
 * link (the newsletter has 28) to a longer one of its own, and it adds an
 * open pixel. The budget leaves 6 KB for that, about 200 bytes a link. The
 * newsletter is measured in English and with text that takes the extended
 * Latin faces. And Gmail drops a <style> longer than 8,192 characters whole,
 * so the head writes every sheet in chunks.
 */
const GMAIL_CLIP = 102 * 1024
const BUDGET = GMAIL_CLIP - 6 * 1024
const STYLE_LIMIT = 8192
const newsletters = ['/parity/budget', '/parity/budget/extended']

for (const path of newsletters) {
  test(`a composed newsletter stays under Gmail’s clip with room for tracking (${path})`, async ({ request }) => {
    const response = await request.get(path)
    expect(response.ok()).toBe(true)
    const html = await response.body()
    expect(html.byteLength, `the newsletter is ${html.byteLength} bytes; the budget is ${BUDGET}`).toBeLessThan(BUDGET)
  })

  test(`no <style> in a composed newsletter is longer than Gmail keeps (${path})`, async ({ request }) => {
    const html = await (await request.get(path)).text()
    const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1])
    expect(styles.length).toBeGreaterThan(0)
    for (const css of styles) expect(css.length).toBeLessThanOrEqual(STYLE_LIMIT)
  })
}

test('the head declares the extended Latin faces only for text that needs them', async ({ request }) => {
  const faces = async (path: string) => (await (await request.get(path)).text()).match(/@font-face\{[^}]*-latin-ext-/g)?.length ?? 0
  expect(await faces('/parity/budget')).toBe(0)
  expect(await faces('/parity/budget/extended')).toBe(9)
})

/*
 * The text that leaves its face to inheritance (utils/email/trim.ts) shows
 * the same face where a client drops the head, and in Outlook on Windows,
 * which carries no face into a nested table (here a rule on every table)
 * and takes the head's face for each cell.
 */
test('every text keeps its face without the head, and in Outlook’s nested tables', async ({ page, request }) => {
  const html = await (await request.get('/parity/budget')).text()
  const faces = async (doc: string) => {
    await page.setContent(doc)
    return page.evaluate(() => {
      const out: string[] = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const parent = walker.currentNode.parentElement
        if (walker.currentNode.textContent?.trim() && parent) out.push(getComputedStyle(parent).fontFamily.split(',')[0].trim())
      }
      return out
    })
  }
  const full = await faces(html)
  expect(full.length).toBeGreaterThan(0)
  expect(await faces(html.replace(/<style[\s\S]*?<\/style>/g, ''))).toEqual(full)
  expect(await faces(html.replace('</head>', "<style>table{font-family:'Times New Roman'}</style></head>"))).toEqual(full)
})
