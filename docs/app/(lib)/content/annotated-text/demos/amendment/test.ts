import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'
import { selectWords } from '../../../../../selecting'

const route = `/preview${path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')}`

// A fill is what it is at once, not on its way there.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

async function open(page: Page) {
  await page.goto(route)
  await page.waitForLoadState('networkidle')
}

/** What the marks on the page are on, a piece after another, without what is only read out. */
const marked = (page: Page) =>
  page.locator('mark').evaluateAll((marks) =>
    marks.map((mark) => [...mark.childNodes].filter((node) => !(node instanceof Element && node.hasAttribute('data-fgd-aside'))).map((node) => node.textContent).join(''))
  )

/** The words held, by the paint on them. */
const held = (page: Page) => page.evaluate(() => [...(CSS.highlights.get('fgd-held') ?? [])].map((range) => (range as Range).toString()))

test('words selected across a change are commented on, and are marked where they were', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  await open(page)

  await selectWords(page, 'are $', '25 a season')
  await page.getByRole('button', { name: 'Comment', exact: true }).click()
  // Quoted as they will read, without the 20 that is struck out.
  await expect(page.getByText('On “are $25 a season”')).toBeVisible()
  // Focus is in the box, so the browser has dropped the selection: the words are held instead, struck ones too.
  const box = page.getByRole('textbox', { name: 'Your comment' })
  await expect(box).toBeFocused()
  expect((await held(page)).join('|').replace('Deleted: ', '').replace('Inserted: ', '')).toBe('are $2025 a season')
  expect(await page.locator('ins').first().evaluate((element) => getComputedStyle(element, '::highlight(fgd-held)').backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')

  await page.keyboard.type('Why not $22?')
  await page.getByRole('button', { name: 'Post Comment' }).click()
  await expect(page.getByRole('list', { name: 'Comments' }).getByText('Why not $22?')).toBeVisible()
  expect(await marked(page)).toEqual(['are $', '20', '25', ' a season'])
  expect(await held(page)).toEqual([])
  // Each piece is in the change it is of.
  await expect(page.locator('del > mark')).toHaveCount(1)
  await expect(page.locator('ins > mark')).toHaveCount(1)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('a mark in several pieces lights up as one, and a press on any of them reads it', async ({ page }) => {
  await open(page)
  await selectWords(page, 'are $', '25 a season')
  await page.getByRole('button', { name: 'Comment', exact: true }).click()
  await page.keyboard.type('Why not $22?')
  await page.getByRole('button', { name: 'Post Comment' }).click()
  await expect(page.locator('mark')).toHaveCount(4)
  // Another is begun, so the first is not being read any more.
  await page.getByRole('button', { name: 'Comment on paragraph 2' }).click()
  await page.mouse.move(2, 2)

  const fills = () => page.locator('mark').evaluateAll((marks) => [...new Set(marks.map((mark) => getComputedStyle(mark).backgroundColor))])
  await expect.poll(async () => (await fills()).length).toBe(1)
  const [rest] = await fills()
  await page.locator('ins > mark').hover()
  await expect.poll(async () => (await fills()).filter((fill) => fill !== rest)).toHaveLength(1)
  await expect.poll(fills).toHaveLength(1)

  await page.locator('del > mark').click()
  await expect(page.getByRole('list', { name: 'Comments' }).getByText('Why not $22?')).toBeVisible()
})

test('all of it can be done from the button beside a paragraph, by keyboard alone', async ({ page }) => {
  await open(page)
  const beside = page.getByRole('button', { name: 'Comment on paragraph 2' })
  await beside.focus()
  await page.keyboard.press('Enter')
  const box = page.getByRole('textbox', { name: 'Your comment' })
  await expect(box).toBeFocused()
  await expect(page.getByText('On “Members water by hand or by drip line, in the early morning.”')).toBeVisible()
  await page.keyboard.type('Drip lines need a timer.')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('list', { name: 'Comments' }).getByText('Drip lines need a timer.')).toBeVisible()
  expect((await marked(page)).join('')).toBe('Members water by hand or by drip line, in the early morning.')
})

test('amendment makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
