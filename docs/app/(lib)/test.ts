import * as fs from 'node:fs'
import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// Every page the sitemap lists: the home page, each section index
// `app/sitemap` imports, and each page that index lists (its
// auto-maintained `[Contents](./x/page.mdx)` links). The full-page
// previews, which no sitemap lists, are checked the same way.
const directory = path.dirname(import.meta.filename)
const sitemap = fs.readFileSync(path.join(directory, '../sitemap/index.ts'), 'utf8')
const sections = [...sitemap.matchAll(/from '\.\.\/\(lib\)\/([^']+)\/page\.mdx'/g)].map((match) => match[1])
const routes = [
  '/',
  ...sections.flatMap((section) => {
    const index = fs.readFileSync(path.join(directory, section, 'page.mdx'), 'utf8')
    const pages = [...index.matchAll(/\[Contents\]\(\.\/([^)]+)\/page\.mdx\)/g)].map((match) => match[1])
    return [`/${section}`, ...pages.map((name) => `/${section}/${name}`)]
  }),
]
const previews = fs
  .readdirSync(path.join(directory, '../preview'), { recursive: true, encoding: 'utf8' })
  .filter((file) => path.basename(file) === 'page.tsx')
  .map((file) => `/preview/${path.dirname(file).split(path.sep).join('/')}`)
  // A page for each paragraph of a text: one of them stands for all.
  .map((route) => route.replace('[article]/[paragraph]', 'article-4/2'))

// Console output that says nothing about the site. Name each entry's source.
const knownNoise = [
  // Chromium's WebGL driver reporting a slow readback while MapLibre draws the Map page.
  /GL Driver Message .*GPU stall due to ReadPixels/,
]

/** Collects uncaught errors, console errors and hydration warnings. Call before `goto`. */
function watchConsole(page: Page) {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(`uncaught: ${error.message}`))
  page.on('console', (message) => {
    const text = message.text()
    if (knownNoise.some((pattern) => pattern.test(text))) return
    if (message.type() === 'error' || (message.type() === 'warning' && /hydrat/i.test(text))) {
      problems.push(`${message.type()}: ${text}`)
    }
  })
  return problems
}

test('home page renders its introduction inside the docs frame', async ({ page }) => {
  const problems = watchConsole(page)

  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: 'FairGarden Design' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'FairGarden Design home' })).toHaveAttribute('href', '/')
  await expect(page.getByRole('navigation', { name: 'Documentation' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Installation' }).first()).toHaveAttribute(
    'href',
    '/overview/installation'
  )

  expect(problems, 'the page should render without errors').toEqual([])
})

test.describe('every page', () => {
  test('the sitemap lists every section', () => {
    // A broken route list would make the loop below pass without checking anything.
    expect(routes.length).toBeGreaterThan(90)
    expect(sections).toEqual(expect.arrayContaining(['overview', 'system', 'forms', 'overlays', 'content', 'data', 'page']))
    expect(previews.length).toBeGreaterThan(0)
  })

  for (const route of [...routes, ...previews]) {
    test(`${route} loads and hydrates without errors`, async ({ page }) => {
      const problems = watchConsole(page)

      const response = await page.goto(route)
      expect(response?.status()).toBe(200)
      await expect(page.locator('body')).toContainText(/\S/)
      // What arrives late (the lazy demos and code, the search index) reports by now.
      await page.waitForLoadState('networkidle')

      expect(problems, 'the page should log no errors or hydration warnings').toEqual([])
    })
  }
})

test.describe('the frame', () => {
  const widths = [390, 1280]
  // A spread of pages whose content is widest or most likely to push the frame.
  const representative = [
    '/',
    '/system/tokens',
    '/forms/select',
    '/navigation/tabs',
    '/navigation/navigation-bar',
    '/overlays/dialog',
    '/content/code-block',
    '/content/carousel',
    '/data/table',
    '/data/scroll-area',
    '/data/chart',
    '/page/app-layout',
    '/page/docs-layout',
  ]
  // The size-determining state that is easiest to get wrong: code windows,
  // a scroll-snap track, a wide table, scroll areas.
  const still = ['/content/code-block', '/content/carousel', '/data/table', '/data/scroll-area']

  for (const width of widths) {
    test.describe(`at ${width}px`, () => {
      test.use({ viewport: { width, height: 900 } })

      for (const route of representative) {
        test(`${route} never scrolls sideways`, async ({ page }) => {
          await page.goto(route)
          await page.waitForLoadState('networkidle')
          await page.evaluate(() => document.fonts.ready)

          // `scrollbar-gutter: stable` keeps the scroll width under the client width by the gutter.
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth
          )
          expect(overflow, 'the page should be no wider than the viewport').toBeLessThanOrEqual(0)
        })
      }

      for (const route of still) {
        test(`${route} paints its final layout first`, async ({ page }) => {
          await page.addInitScript(() => {
            const shifts: { value: number; sources: string[] }[] = []
            Object.assign(window, { layoutShifts: shifts })
            type LayoutShift = PerformanceEntry & {
              value: number
              hadRecentInput: boolean
              sources?: { node?: Node | null }[]
            }
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries() as LayoutShift[]) {
                if (entry.hadRecentInput) continue
                shifts.push({
                  value: entry.value,
                  sources: (entry.sources ?? []).map(({ node }) =>
                    node instanceof Element ? `${node.tagName.toLowerCase()}.${node.className}` : String(node)
                  ),
                })
              }
            }).observe({ type: 'layout-shift', buffered: true })
          })

          await page.goto(route)
          // The fonts and the lazy code and its colours are what could still move it.
          await page.waitForLoadState('networkidle')
          await page.evaluate(() => document.fonts.ready)
          await page.evaluate(
            () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          )

          const shifts = await page.evaluate(() => (window as unknown as { layoutShifts: unknown[] }).layoutShifts)
          expect(shifts, 'nothing should move after the first paint').toEqual([])
        })
      }
    })
  }
})

test('the sidebar marks the current page and keeps it in view', async ({ page }) => {
  await page.goto('/data/table')

  const sidebar = page.getByRole('navigation', { name: 'Documentation' })
  const current = sidebar.locator('[aria-current="page"]')
  await expect(current).toHaveCount(1)
  await expect(current).toHaveText('Table')
  await expect(current).toHaveAttribute('href', '/data/table')
  // Far down the list, so the column has scrolled itself to it.
  await expect(current).toBeInViewport()
})

test.describe('the drawer on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('opens on the current page and gives focus back when it closes', async ({ page }) => {
    await page.goto('/data/table')
    await expect(page.getByRole('navigation', { name: 'Documentation' })).toBeHidden()

    const menu = page.getByRole('button', { name: 'Menu' })
    await menu.click()

    const drawer = page.getByRole('dialog', { name: 'Menu' })
    await expect(drawer).toBeVisible()
    const current = drawer.getByRole('navigation', { name: 'Documentation' }).locator('[aria-current="page"]')
    await expect(current).toHaveText('Table')
    await expect(current).toBeFocused()

    // Focus is trapped: tabbing backwards past the first control stays in the sheet.
    for (let step = 0; step < 4; step++) await page.keyboard.press('Shift+Tab')
    expect(await drawer.evaluate((sheet) => sheet.contains(document.activeElement))).toBe(true)

    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(menu).toBeFocused()
  })

  test('closes when a link in it is followed, the current page’s too, and not for a new tab', async ({ page, context }) => {
    await page.goto('/data/table')
    const drawer = page.getByRole('dialog', { name: 'Menu' })
    const open = async () => {
      await page.getByRole('button', { name: 'Menu' }).click()
      await expect(drawer).toBeVisible()
    }

    await open()
    await drawer.getByRole('link', { name: 'Chart', exact: true }).click()
    await expect(page).toHaveURL('/data/chart')
    await expect(drawer).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'Chart' })).toBeVisible()

    await open()
    await drawer.getByRole('link', { name: 'Chart', exact: true }).click()
    await expect(drawer).toHaveCount(0)

    await open()
    const tab = context.waitForEvent('page')
    // Data's Table: the Email section has a Table too.
    await drawer.getByRole('list', { name: 'Data' }).getByRole('link', { name: 'Table', exact: true }).click({ modifiers: ['ControlOrMeta'] })
    await (await tab).close()
    await expect(drawer).toBeVisible()
    await expect(page).toHaveURL('/data/chart')

    // The logo is a link like any other.
    await drawer.getByRole('link', { name: 'FairGarden Design home' }).click()
    await expect(page).toHaveURL('/')
    await expect(drawer).toHaveCount(0)
  })

  test('closes when the window widens past the threshold and focuses the sidebar', async ({ page }) => {
    await page.goto('/data/table')
    await page.getByRole('button', { name: 'Menu' }).click()
    const drawer = page.getByRole('dialog', { name: 'Menu' })
    await expect(drawer).toBeVisible()

    // Past --fgd-nav-inline-n-above (1024px), where the sidebar column appears.
    await page.setViewportSize({ width: 1280, height: 844 })
    await expect(drawer).toBeHidden()
    const current = page.getByRole('navigation', { name: 'Documentation' }).locator('[aria-current="page"]')
    await expect(current).toBeVisible()
    await expect(current).toBeFocused()
  })
})

test('the skip link is the first stop and lands on the main content', async ({ page }) => {
  await page.goto('/forms/select')
  await expect(page.getByRole('button', { name: 'Search' })).toBeEnabled()

  // The layout renders the page's one skip link; the Navigation Bar renders none.
  const skip = page.getByRole('link', { name: 'Skip to main content' })
  await expect(skip).toHaveCount(1)
  await page.keyboard.press('Tab')
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()

  const target = await skip.getAttribute('href')
  expect(target).toMatch(/^#.+/)
  await expect(page.getByRole('main')).toHaveAttribute('id', target!.slice(1))
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`${target}$`))
})

test.describe('search', () => {
  test('opens from the header button and closes with Escape', async ({ page }) => {
    await page.goto('/forms/select')

    const trigger = page.getByRole('button', { name: 'Search' })
    await trigger.click()

    const dialog = page.getByRole('dialog', { name: 'Search' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('combobox', { name: 'Search' })).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('opens with Ctrl K or ⌘K and finds a page', async ({ page }) => {
    await page.goto('/forms/select')
    // The shortcut listens once the page has hydrated.
    await expect(page.getByRole('button', { name: 'Search' })).toBeEnabled()
    await page.waitForLoadState('networkidle')

    await page.keyboard.press('ControlOrMeta+k')

    const dialog = page.getByRole('dialog', { name: 'Search' })
    await expect(dialog).toBeVisible()
    await page.keyboard.type('carousel')
    // The page itself ranks first, above its sections and exports.
    const result = dialog.getByRole('option').first()
    await expect(result).toHaveAttribute('href', '/content/carousel')

    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/content/carousel')
    await expect(page.getByRole('heading', { level: 1, name: 'Carousel' })).toBeVisible()
    await expect(dialog).toBeHidden()
  })

  test('moves through the results by arrow key and closes on an outside press', async ({ page }) => {
    await page.goto('/forms/select')
    await page.waitForLoadState('networkidle')

    await page.keyboard.press('ControlOrMeta+k')
    const dialog = page.getByRole('dialog', { name: 'Search' })
    await expect(dialog).toBeVisible()
    await page.keyboard.type('dialog')

    const options = dialog.getByRole('option')
    await expect(options.nth(1)).toBeVisible()
    // The first result is highlighted as the query lands; ArrowDown moves to the second.
    await expect(options.first()).toHaveAttribute('data-highlighted', /.*/)
    await page.keyboard.press('ArrowDown')
    await expect(options.nth(1)).toHaveAttribute('data-highlighted', /.*/)
    await expect(options.first()).not.toHaveAttribute('data-highlighted', /.*/)
    // Typing still goes to the input while the list is navigated.
    await expect(dialog.getByRole('combobox', { name: 'Search' })).toBeFocused()

    // Well outside the centred popup.
    await page.mouse.click(5, 5)
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL('/forms/select')
  })
})

// Each email demo's frame shows the email its own route renders (createEmailDemo:
// app/preview/<docs path>/demos/<name>/route.tsx); a demo without one frames a 404.
const emailDemos = fs
  .readdirSync(path.join(directory, 'email'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(directory, 'email', entry.name, 'demos')))
  .flatMap((entry) =>
    fs
      .readdirSync(path.join(directory, 'email', entry.name, 'demos'), { withFileTypes: true })
      .filter((demo) => demo.isDirectory())
      .map((demo) => `/preview/email/${entry.name}/demos/${demo.name}`)
  )

test.describe('every email demo', () => {
  test('is found', () => {
    expect(emailDemos.length).toBeGreaterThan(20)
  })

  for (const route of emailDemos) {
    test(`${route} serves its email`, async ({ request }) => {
      const response = await request.get(route)
      expect(response.status()).toBe(200)
      expect(await response.text()).toContain('<html')
    })
  }
})
