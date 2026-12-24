import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
import { selectByTouch, selectWords, wordsAt } from '../../../../../selecting'

// On its preview route, a page of its own, so what is selected is all there is.
const route = `/preview${path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')}`

async function open(page: Page) {
  await page.goto(route)
  await page.waitForLoadState('networkidle')
  return page.getByRole('status').first()
}

test('selected words are given by paragraph and character, as they are in the text', async ({ page }) => {
  const said = await open(page)
  // Held down, the selection is still being made, however long.
  await selectWords(page, 'Dues are', '$25 a season', { hold: true })
  await page.waitForTimeout(500)
  await expect(said).toHaveText('Nothing selected')
  await page.mouse.up()
  await expect(said).toHaveText('rules, 2:0 to 2:21, “Dues are $25 a season”')

  // The other way round it is the same words.
  await page.mouse.click(2, 2)
  await expect(said).toHaveText('Nothing selected')
  await selectWords(page, 'Dues are', '$25 a season', { backwards: true })
  await expect(said).toHaveText('rules, 2:0 to 2:21, “Dues are $25 a season”')
})

test('a selection over paragraphs begins in one and ends in another, and stops where the text does', async ({ page }) => {
  const said = await open(page)
  await selectWords(page, 'more time.', 'Whoever leaves')
  await expect(said).toHaveText(/^rules, 2:77 to 3:14, “more time\.\s+Whoever leaves”$/)

  // On into what is under the text, which is none of it.
  const [{ start }, below] = await Promise.all([wordsAt(page, 'locks the gate.'), said.boundingBox()])
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(below!.x + 60, below!.y + below!.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(said).toHaveText('rules, 3:40 to 3:55, “locks the gate.”')
})

test('what is only read out counts nothing, and a blank taken with a word is left out', async ({ page }) => {
  const said = await open(page)
  // In the marked words, before which “Commented:” is read out.
  await selectWords(page, 'the early')
  await expect(said).toHaveText('rules, 1:25 to 1:34, “the early”')
  await page.mouse.click(2, 2)
  await selectWords(page, 'and keep ')
  await expect(said).toHaveText('rules, 1:44 to 1:52, “and keep”')
})

test('a selection made with no pointer, as a phone’s, is heard of once it stays', async ({ page }) => {
  const said = await open(page)
  await selectByTouch(page, 'closes the shed')
  await expect(said).toHaveText('rules, 3:20 to 3:35, “closes the shed”')
  await page.evaluate(() => document.getSelection()!.removeAllRanges())
  await expect(said).toHaveText('Nothing selected')
})

test('a press on marked words reads them, and selecting some of them does not', async ({ page }) => {
  const said = await open(page)
  const mark = page.locator('mark')
  const fill = () => mark.evaluate((element) => getComputedStyle(element).backgroundColor)
  /** The frame round the one being read: more than its color says it. */
  const frame = () => mark.evaluate((element) => getComputedStyle(element).borderBlockStartWidth)
  /** Where the last word of the marked rule ends, which nothing may move. */
  const end = async () => (await wordsAt(page, 'the paths.')).end
  const [rest, before] = [await fill(), await end()]
  expect(await frame()).toBe('0px')

  await selectWords(page, 'the early')
  await expect(said).toHaveText('rules, 1:25 to 1:34, “the early”')
  await page.mouse.move(2, 2)
  await expect.poll(fill).toBe(rest)

  await page.mouse.click(2, 2)
  await expect(said).toHaveText('Nothing selected')
  const { start } = await wordsAt(page, 'early morning')
  await page.mouse.click(start.x, start.y)
  await expect(said).toHaveText('Reading early')
  // It is the one being read, and stays so with the pointer gone.
  await page.mouse.move(2, 2)
  await expect.poll(fill).not.toBe(rest)
  expect(await frame()).toBe('1px')
  expect(await end()).toEqual(before)
})
