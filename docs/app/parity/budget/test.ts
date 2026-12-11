import { test, expect } from '@playwright/test'

/*
 * What a composed email may weigh (./Newsletter.tsx). Gmail clips a message
 * past 102 KB of HTML behind "View entire message", which hides the footer
 * (the unsubscribe and the postal address), so a newsletter must stay under
 * it. And Gmail drops a <style> longer than 8,192 characters whole, so the
 * head writes every sheet in chunks.
 */
const GMAIL_CLIP = 102 * 1024
const STYLE_LIMIT = 8192

test('a composed newsletter stays under Gmail’s clip', async ({ request }) => {
  const response = await request.get('/parity/budget')
  expect(response.ok()).toBe(true)
  const html = await response.body()
  expect(html.byteLength, `the newsletter is ${html.byteLength} bytes; Gmail clips at ${GMAIL_CLIP}`).toBeLessThan(GMAIL_CLIP)
})

test('no <style> in a composed newsletter is longer than Gmail keeps', async ({ request }) => {
  const html = await (await request.get('/parity/budget')).text()
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1])
  expect(styles.length).toBeGreaterThan(0)
  for (const css of styles) expect(css.length).toBeLessThanOrEqual(STYLE_LIMIT)
})

test('the head declares the extended Latin faces only for text that needs them', async ({ request }) => {
  const faces = async (path: string) => (await (await request.get(path)).text()).match(/@font-face\{[^}]*-latin-ext-/g)?.length ?? 0
  expect(await faces('/parity/budget')).toBe(0)
  expect(await faces(`/parity/budget?name=${encodeURIComponent('Zofia Wąsowska')}`)).toBe(9)
})
