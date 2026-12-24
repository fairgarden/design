import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

/** The demo's preview surface, once its code has loaded. */
async function openPreview(page: Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The Demo's preview surface, without its code (a stable CSS Module local name).
  return demo.locator('[class*="_preview"]').first()
}

test('redline strikes deletions and double-underlines insertions, each named for a screen reader', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openPreview(page)

  // Three words or phrases deleted; three inserted, and Section 4 added whole.
  const deleted = preview.locator('del')
  const inserted = preview.locator('ins')
  await expect(deleted).toHaveCount(3)
  await expect(inserted).toHaveCount(4)
  await expect(deleted.first()).toHaveText('Deleted: monthly')
  await expect(inserted.first()).toHaveText('Inserted: at least quarterly,')
  await expect(inserted.last()).toContainText('Section 4. Remote participation.')

  // The word is read out, never shown.
  await expect(deleted.first().getByText('Deleted:')).toHaveCSS('position', 'absolute')

  // A change is a line on its words, never a fill.
  await expect(deleted.first()).toHaveCSS('text-decoration-line', 'line-through')
  await expect(inserted.first()).toHaveCSS('text-decoration-line', 'underline')
  await expect(inserted.first()).toHaveCSS('text-decoration-style', 'double')
  await expect(inserted.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')

  // Unchanged paragraphs read as they are.
  await expect(preview.getByText('Section 2. Quorum.')).toBeVisible()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('an insertion’s line is the success color, whatever the page’s own colors', async ({ page }) => {
  const preview = await openPreview(page)
  /** The first insertion's and deletion's lines beside the colors they could be, in the scope they sit in. */
  const lines = (options: { ground?: [ground: string, tone: string, scheme: string]; scales?: [primary: string, secondary: string] }) =>
    preview.locator('ins').first().evaluate((inserted, { ground, scales }) => {
      // The Text Diff writes its scope on its own root.
      const scope = inserted.closest<HTMLElement>('[data-ground]')!
      if (ground) {
        const [name, tone, scheme] = ground
        Object.assign(scope.dataset, { ground: name, tone, scheme, theme: scheme })
      }
      for (let step = 1; step <= 12 && scales; step += 1) {
        scope.style.setProperty(`--primary${step}`, `var(--${scales[0]}${step})`)
        scope.style.setProperty(`--secondary${step}`, `var(--${scales[1]}${step})`)
      }
      const probe = scope.appendChild(document.createElement('span'))
      const color = (name: string) => {
        probe.style.color = `var(${name})`
        return getComputedStyle(probe).color
      }
      const line = (element: Element) => getComputedStyle(element).textDecorationColor
      const found = {
        inserted: line(inserted),
        deleted: line(scope.querySelector('del')!),
        green: color('--green11'),
        darkGreen: color('--green12'),
        red: color('--red11'),
        accent: color('--role-accent'),
        ink: color('--primary12'),
      }
      probe.remove()
      return found
    }, options)

  const own = await lines({})
  expect(own.inserted).toBe(own.green)

  // Print is one ink.
  await page.emulateMedia({ media: 'print' })
  expect((await lines({})).inserted).toBe('rgb(0, 0, 0)')
  await page.emulateMedia({ media: null })

  // Another theme's scales change the accent, never the two marks.
  const themed = await lines({ scales: ['mauve', 'purple'] })
  expect(themed.accent).not.toBe(own.accent)
  expect(themed.inserted).toBe(own.inserted)
  expect(themed.deleted).toBe(themed.red)

  // The fields: green where it holds 3:1, a step darker on the bright ones, the ink on the green ones.
  const royal = await lines({ ground: ['royal', 'solid-dark', 'dark'] })
  expect(royal.inserted).toBe(royal.green)
  const pink = await lines({ ground: ['pink', 'solid-light', 'light'] })
  expect(pink.inserted).toBe(pink.darkGreen)
  for (const ground of [['leaf', 'solid-light', 'light'], ['forest', 'dark-tinted', 'dark']] as [string, string, string][]) {
    const green = await lines({ ground })
    expect(green.inserted, ground[0]).toBe(green.ink)
    expect(green.inserted, ground[0]).not.toBe(green.green)
  }
})

test('redline makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
