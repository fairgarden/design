import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

const route = path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

/** The demo's preview surface, which is in the page's first HTML. */
const preview = (page: Page) => page.locator('.demo').first().locator('[class*="_preview"]').first()

const looks = (page: Page) =>
  preview(page)
    .locator('mark')
    .evaluateAll((marks) =>
      marks.map((mark) => {
        const { backgroundColor, borderInlineStartWidth, borderInlineEndWidth, borderInlineStartColor, color } = getComputedStyle(mark)
        return { fill: backgroundColor, ink: color, edge: borderInlineStartColor, ends: [borderInlineStartWidth, borderInlineEndWidth] }
      })
    )

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the marks are in the first HTML', async ({ page }) => {
    await page.goto(route)
    // Two marks that overlap, and one over two rules: five pieces, a bar where each mark begins and ends.
    await expect(preview(page).locator('mark')).toHaveCount(5)
    const ends = (await looks(page)).map((mark) => mark.ends.map((width) => width !== '0px'))
    expect(ends).toEqual([
      [true, true],
      [true, false],
      [true, true],
      [false, false],
      [false, true],
    ])
    await expect(preview(page).getByText('Commented:')).toHaveCount(3)
    // The bar that ends one is over the fill of the mark that goes on from there.
    const over = await preview(page)
      .locator('mark')
      .nth(2)
      .evaluate((mark) => {
        const boxes = mark.getClientRects()
        const last = boxes[boxes.length - 1]
        return document.elementFromPoint(last.right - 1, last.top + last.height / 2) === mark
      })
    expect(over).toBe(true)
  })
})

test('marking words moves none of them', async ({ page }) => {
  await page.goto(route)
  await page.evaluate(() => document.fonts.ready)
  const moved = await preview(page).evaluate((root) =>
    [...root.querySelectorAll('p')].map((paragraph) => {
      /** Where each letter of the paragraph is. */
      const letters = () => {
        const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT)
        const boxes: number[][] = []
        while (walker.nextNode()) {
          const node = walker.currentNode as Text
          if (node.parentElement!.closest('[data-fgd-aside]')) continue
          for (let at = 0; at < node.length; at += 1) {
            const range = document.createRange()
            range.setStart(node, at)
            range.setEnd(node, at + 1)
            const { left, top } = range.getBoundingClientRect()
            boxes.push([left, top])
          }
        }
        return boxes
      }
      const marked = letters()
      const words = [...paragraph.childNodes].map((node) => (node instanceof Element ? [...node.childNodes].filter((child) => !(child instanceof Element)).map((child) => child.textContent).join('') : node.textContent)).join('')
      paragraph.textContent = words
      const plain = letters()
      return { count: [marked.length, plain.length], most: Math.max(...marked.map(([left, top], index) => Math.max(Math.abs(left - plain[index][0]), Math.abs(top - plain[index][1])))) }
    })
  )
  for (const { count, most } of moved) {
    expect(count[0]).toBe(count[1])
    // Letters either side of a mark lose their kerning, no more.
    expect(most).toBeLessThan(0.5)
  }
})

test('on paper the fill goes and the bars stay; under forced colors both are the system’s', async ({ page }) => {
  await page.goto(route)
  const [screen] = await looks(page)
  await page.emulateMedia({ media: 'print' })
  // At once: a page is printed as it is, with nothing fading.
  const [paper] = await looks(page)
  expect(paper.fill).toBe('rgb(255, 255, 255)')
  expect(paper.edge).toBe('rgb(0, 0, 0)')
  expect(paper.ends).toEqual(screen.ends)
  expect(screen.ends).toEqual(['2px', '2px'])

  await page.emulateMedia({ media: 'screen', forcedColors: 'active' })
  const system = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.cssText = 'forced-color-adjust: none; background-color: Mark; color: MarkText'
    const { backgroundColor, color } = getComputedStyle(probe)
    probe.remove()
    return { fill: backgroundColor, ink: color }
  })
  await expect.poll(async () => (await looks(page))[0]).toMatchObject(system)
  expect((await looks(page))[0].ends).toEqual(['2px', '2px'])
})

test('comments makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
