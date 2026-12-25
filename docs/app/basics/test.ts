import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'

/*
 * The demo at the top of each component's page: it is what a reader sees
 * first and copies. Each is opened on a phone and on a desktop. It shows
 * something, reports no error and is no wider than the page. A new page is
 * covered as soon as it is there.
 */
const docs = path.join(import.meta.dirname, '../(lib)')

/** The first demo of each component's page, by category. */
const basics = readdirSync(docs, { recursive: true, encoding: 'utf8' })
  .filter((file) => /^(?!overview|system)[^/]+\/[^/]+\/page\.mdx$/.test(file))
  .sort()
  .flatMap((file) => {
    const demo = readFileSync(path.join(docs, file), 'utf8').match(/^import \{ Demo\w+ \} from '\.\/(demos\/[\w-]+)'$/m)
    return demo ? [`/${path.dirname(file)}/${demo[1]}`] : []
  })

for (const [category, routes] of Map.groupBy(basics, (route) => route.split('/')[1])) {
  test(`the first demos of ${category} show, without an error`, async ({ page }) => {
    test.setTimeout(routes.length * 20_000)
    let errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    for (const route of routes) {
      for (const width of [390, 1280]) {
        errors = []
        await page.setViewportSize({ width, height: 900 })
        await page.goto(route)
        const preview = page.locator('.demo [class*="_preview"]').first()
        const box = await preview.boundingBox()
        const shown = await preview.evaluate((element) =>
          [...element.children].some((child) => child.checkVisibility() && child.getBoundingClientRect().height > 0)
        )
        const wider = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth))
        expect.soft({ box: box != null, shown, wider, errors }, `${route} at ${width} px`).toEqual({ box: true, shown: true, wider: 0, errors: [] })
      }
    }
  })
}
