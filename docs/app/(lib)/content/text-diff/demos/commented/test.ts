import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

const route = path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

const preview = (page: Page) => page.locator('.demo').first().locator('[class*="_preview"]').first()

test('a commented paragraph stays in view, its words marked, with the way to what was said beside it', async ({ page }) => {
  await page.goto(route)
  const text = preview(page)
  // Section 4 has not changed: it is there for its comment, with a section on each side.
  await expect(text.getByText('Section 4. Dues.')).toBeVisible()
  await expect(text.getByText('Section 3. Members.')).toBeVisible()
  await expect(text.getByText('Section 1. Name.')).toBeHidden()
  await expect(text.getByRole('link', { name: '1 comment on Section 4' })).toHaveAttribute('href', '#comment-dues')
  await expect(text.getByRole('link', { name: 'Comment on Section 5' })).toBeVisible()
  await expect(text.locator('#section-4 mark')).toHaveText('Commented: as the Board sets them')
  await expect(text.locator('#section-4 mark')).toHaveAttribute('aria-details', 'comment-dues')
})

for (const width of [360, 1000]) {
  test(`what stands beside a paragraph takes no room from another, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(route)
    const rows = await preview(page)
      .locator('[id^="section-"]')
      .evaluateAll((places) =>
        places
          .filter((place) => place.checkVisibility())
          .map((place) => {
            const [words, aside] = [place.children[0], place.children[1]].map((element) => element.getBoundingClientRect())
            const control = place.children[1].firstElementChild!.getBoundingClientRect()
            const line = Number.parseFloat(getComputedStyle(place.children[0]).lineHeight)
            const tall = place.getBoundingClientRect().height
            return {
              words: words.width,
              // As tall as its lines, and no taller for its control: one line alone has a little more under it.
              extra: words.height > 40.5 ? Math.abs(words.height / line - Math.round(words.height / line)) : Math.abs(tall - 40) / line,
              tall: Math.abs(tall - words.height),
              inside: control.left >= aside.left - 1 && control.right <= aside.right + 1,
              // On the first line.
              level: Math.abs((control.top + control.bottom) / 2 - (words.top + line / 2)),
            }
          })
      )
    expect(rows.length).toBeGreaterThan(2)
    expect(new Set(rows.map(({ words }) => Math.round(words))).size).toBe(1)
    for (const { extra, tall, inside, level } of rows) {
      expect(extra).toBeLessThan(0.02)
      expect(tall).toBeLessThan(0.5)
      expect(inside).toBe(true)
      expect(level).toBeLessThan(1)
    }
  })
}

for (const kind of ['inline', 'split']) {
  for (const width of [360, 1000]) {
    test(`nothing moves as a first comment comes, not even beside one line, in ${kind} at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(route)
      const text = preview(page)
      const found = await text.evaluate((demo, how) => {
        const places = [...demo.querySelectorAll('[id^="section-"]')].filter((place) => place.checkVisibility())
        const root = places[0].parentElement!
        if (how === 'split') root.className = root.className.replace(/(\S*_)inline\b/, '$1split')
        // Each is one line, beside its button alone.
        for (const place of places) {
          for (const words of place.querySelectorAll('p')) words.textContent = 'One line.'
          while (place.children[1].children.length > 1) place.children[1].lastElementChild!.remove()
        }
        const tops = () => places.map((place) => Math.round(place.getBoundingClientRect().top))
        const before = tops()
        const count = (place: Element) => {
          const link = place.children[1].firstElementChild!.cloneNode(true) as Element
          place.children[1].append(link)
          return link
        }
        const links = places.map((place) => [place.children[1].firstElementChild!, count(place)]).flat()
        const middles = links.map((link) => {
          const { top, bottom } = link.getBoundingClientRect()
          return (top + bottom) / 2
        })
        return { split: getComputedStyle(root.querySelector('[class*="_aside"]')!).top, before, after: tops(), apart: middles.slice(1).map((middle, index) => middle - middles[index]) }
      }, kind)
      expect(found.before.length).toBeGreaterThan(2)
      expect(Number.parseFloat(found.split) > 0).toBe(kind === 'split')
      expect(found.after).toEqual(found.before)
      // Each has 24 px of its own to be pressed in.
      expect(Math.min(...found.apart)).toBeGreaterThanOrEqual(24)
    })
  }
}

test('in large text on a phone what stands beside a paragraph is under it, and the words have the width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const client = await page.context().newCDPSession(page)
  await client.send('Page.setFontSizes', { fontSizes: { standard: 48, fixed: 39 } })
  await page.goto(route)
  const row = preview(page).locator('#section-4')
  const [words, link, all] = await Promise.all([row.locator('p').boundingBox(), row.getByRole('link').first().boundingBox(), row.boundingBox()])
  expect(words!.width).toBeCloseTo(all!.width, 0)
  expect(link!.y).toBeGreaterThanOrEqual(words!.y + words!.height - 1)
})

test('on paper the words have the room, and only the marks are printed', async ({ page }) => {
  await page.goto(route)
  await page.emulateMedia({ media: 'print' })
  const text = preview(page)
  await expect(text.getByRole('link', { name: '1 comment on Section 4' })).toBeHidden()
  const [row, words] = await Promise.all([text.locator('#section-4').boundingBox(), text.locator('#section-4 p').boundingBox()])
  expect(words!.width).toBeCloseTo(row!.width, 0)
  await expect(text.locator('#section-4 mark')).toBeVisible()
})

test('under forced colors a change’s line is in the ink of the words it is under', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(route)
  const { line, inks } = await preview(page)
    .locator('ins > mark')
    .evaluate((mark) => {
      const { textDecorationLine, textDecorationStyle, textDecorationColor, color } = getComputedStyle(mark)
      const probe = document.body.appendChild(document.createElement('i'))
      probe.style.cssText = 'forced-color-adjust: none; color: MarkText'
      return { line: `${textDecorationLine} ${textDecorationStyle}`, inks: [getComputedStyle(probe).color, color, textDecorationColor] }
    })
  expect(line).toBe('underline double')
  // The system's ink for marked words, for them and for the line.
  expect(inks).toEqual([inks[0], inks[0], inks[0]])
})
