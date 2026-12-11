import { createRequire } from 'node:module'
import path from 'node:path'
import type { Browser, Page } from '@playwright/test'

/*
 * What every parity check opens: a component's parity page and its email
 * (parity.tsx) side by side in one browser context, at one of the email's
 * widths and in one color scheme, with the email's webfonts served from this
 * machine's Fontsource packages (the same files jsDelivr serves, so no test
 * waits on the network), no scrollbar taking width on either side, and the
 * fonts loaded. The checks: expectParity.ts (named targets), expectStyles.ts
 * (any part's computed properties), expectLayout.ts (every edge and text in
 * a case) and rhythm.ts (where the parts sit against each other).
 */

/** The email's two widths (600 px, and the narrow layout's 360 px) and both schemes. */
export const viewports = (['light', 'dark'] as const).flatMap((colorScheme) =>
  [600, 360].map((width) => ({ width, colorScheme }))
)

const require = createRequire(path.join(import.meta.dirname, '../../../package.json'))

async function serveFontsLocally(page: Page) {
  await page.route('https://cdn.jsdelivr.net/npm/**', async (route) => {
    const match = new URL(route.request().url()).pathname.match(/^\/npm\/(@[^/]+\/[^@/]+)@[^/]+\/files\/(.+)$/)
    if (!match) return route.abort()
    const directory = path.dirname(require.resolve(`${match[1]}/package.json`))
    await route.fulfill({ path: path.join(directory, 'files', match[2]), contentType: 'font/woff2' })
  })
}

async function open(page: Page, url: string) {
  await page.goto(url)
  await page.addStyleTag({ content: 'html{scrollbar-width:none !important;scrollbar-gutter:auto !important}' })
  await page.evaluate(() => document.fonts.ready)
}

/** The component's parity email rendered for color print, in `page`'s context. */
export async function openColorPrint(page: Page, file: string) {
  const color = await page.context().newPage()
  await serveFontsLocally(color)
  await open(color, `/parity/${component(file)}/email?print=color`)
  return color
}

/** The parity page and email of the component whose `test.ts` is `file`; `close` ends the context. */
export async function openParity(
  browser: Browser,
  baseURL: string | undefined,
  file: string,
  viewport: { width: number; colorScheme: 'light' | 'dark' }
) {
  const route = `/parity/${component(file)}`
  const context = await browser.newContext({
    baseURL,
    viewport: { width: viewport.width, height: 800 },
    colorScheme: viewport.colorScheme,
    reducedMotion: 'reduce',
  })
  const web = await context.newPage()
  const email = await context.newPage()
  await serveFontsLocally(email)
  await open(web, route)
  await open(email, `${route}/email`)
  return { web, email, close: () => context.close() }
}

/** The component a parity `test.ts` belongs to: its folder's name. */
export function component(file: string) {
  return path.basename(path.dirname(file))
}
