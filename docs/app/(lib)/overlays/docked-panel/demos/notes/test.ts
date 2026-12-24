import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

const route = `/preview${path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')}`

test.use({ contextOptions: { reducedMotion: 'reduce' } })

async function open(page: Page, width: number, height = 800) {
  await page.setViewportSize({ width, height })
  await page.goto(route)
  await page.waitForLoadState('networkidle')
}

const notesOn = (page: Page, bed: number) => page.getByRole('button', { name: `Notes on Bed ${bed}` })
const panel = (page: Page) => page.getByRole('complementary', { name: /Notes on/ })

/** Where an element is, to the pixel. */
const edges = (element: Locator) =>
  element.evaluate((node) => {
    const { left, right, top, bottom } = node.getBoundingClientRect()
    return { left: Math.round(left), right: Math.round(right), top: Math.round(top), bottom: Math.round(bottom) }
  })

/** How wide the window is, less the room its scrollbar always has. */
const across = (page: Page) => page.evaluate(() => Math.round(document.body.getBoundingClientRect().width))

test('it is a landmark named by its title, and the page beside it stays in use', async ({ page }) => {
  await open(page, 390)
  await expect(page.getByRole('complementary')).toHaveCount(0)
  await notesOn(page, 3).click()
  await expect(panel(page)).toHaveAccessibleName('Notes on Bed 3, squash')
  // Focus is in it, to be read from the top.
  await expect(panel(page)).toBeFocused()

  // Another is a press away, with the first still open: it starts over for that one.
  await panel(page).getByRole('textbox').focus()
  await notesOn(page, 1).click()
  await expect(panel(page)).toHaveAccessibleName('Notes on Bed 1, tomatoes')
  await expect(panel(page)).toBeFocused()
  await expect(page.getByRole('complementary')).toHaveCount(1)
  // A press beside it leaves it open.
  await page.mouse.click(200, 20)
  await expect(panel(page)).toBeVisible()
})

test('Tab goes through it and out, as through the rest of the page', async ({ page }) => {
  await open(page, 390)
  await notesOn(page, 2).focus()
  await page.keyboard.press('Enter')
  await expect(panel(page)).toBeFocused()
  const stops: string[] = []
  for (let press = 0; press < 5; press += 1) {
    await page.keyboard.press('Tab')
    stops.push(await page.evaluate(() => (document.activeElement === document.body ? 'out' : document.activeElement!.textContent || document.activeElement!.tagName)))
  }
  // The empty note's button is off, and still a stop. Then it is out, with no stop that is nothing.
  expect(stops.slice(0, 4)).toEqual(['Close', 'TEXTAREA', 'Add Note', 'Watered Today'])
  expect(stops[4]).not.toMatch(/^(Close|TEXTAREA|SPAN|)$/)
})

test('Escape and the X close it, and focus goes back to what opened it', async ({ page }) => {
  await open(page, 390)
  for (const close of ['Escape', 'Enter']) {
    await notesOn(page, 1).focus()
    await page.keyboard.press('Enter')
    await expect(panel(page)).toBeFocused()
    if (close === 'Enter') await panel(page).getByRole('button', { name: 'Close' }).focus()
    await page.keyboard.press(close)
    await expect(panel(page)).toHaveCount(0)
    await expect(notesOn(page, 1)).toBeFocused()
  }
  // Somebody who has gone back to the page keeps their place there.
  await page.keyboard.press('Enter')
  await notesOn(page, 2).focus()
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await expect(notesOn(page, 2)).toBeFocused()
})

test('words somebody has begun are there again, however they closed it and wherever they went', async ({ page }) => {
  await open(page, 390)
  await notesOn(page, 1).click()
  const box = panel(page).getByRole('textbox')
  await box.fill('Tie up the tall ones')
  // The composer keeps them, so there is nothing for Escape to spare.
  await page.keyboard.press('Escape')
  await expect(panel(page)).toHaveCount(0)
  await notesOn(page, 2).click()
  await expect(box).toHaveValue('')
  // From one bed to another with the panel open, and back.
  await notesOn(page, 1).click()
  await expect(box).toHaveValue('Tie up the tall ones')
  await panel(page).getByRole('button', { name: 'Close' }).click()
  await notesOn(page, 1).click()
  await expect(box).toHaveValue('Tie up the tall ones')

  await panel(page).getByRole('button', { name: 'Add Note' }).click()
  await expect(panel(page).getByRole('list').getByText('Tie up the tall ones')).toBeVisible()
  await page.keyboard.press('Escape')
  await notesOn(page, 1).click()
  await expect(box).toHaveValue('')
})

test('focus stays in it when what had it goes', async ({ page }) => {
  await open(page, 390)
  await notesOn(page, 3).click()
  await panel(page).getByRole('button', { name: 'Done' }).focus()
  await page.keyboard.press('Enter')
  await expect(panel(page).getByRole('button', { name: 'Done' })).toHaveCount(0)
  await expect(panel(page)).toBeFocused()
})

test('at the foot of a phone a toast stands on it, and it doesn’t move', async ({ page }) => {
  await open(page, 390, 844)
  await notesOn(page, 1).click()
  const before = await edges(panel(page))
  expect([before.left, before.right, before.bottom]).toEqual([0, await across(page), 844])
  expect(before.bottom - before.top).toBeLessThanOrEqual(Math.ceil(844 * 0.45))

  const watered = panel(page).getByRole('button', { name: 'Watered Today' })
  await watered.click()
  const toast = page.getByText('Watering of Bed 1, tomatoes is noted.').locator('xpath=ancestor::*[@data-base-ui-swipe-ignore or @role="dialog" or @role="alertdialog"][1]')
  await expect(toast).toBeVisible()
  expect(await edges(panel(page))).toEqual(before)
  expect((await edges(toast)).bottom).toBe(before.top)
  // Nothing covers the button somebody is about to press again.
  await watered.click({ trial: true })

  // The panel goes, and the toast is at the foot.
  await panel(page).getByRole('button', { name: 'Close' }).click()
  await expect.poll(async () => (await edges(toast)).bottom).toBe(844)
})

test('the page can be read to its last line under it', async ({ page }) => {
  await open(page, 390, 844)
  await notesOn(page, 1).click()
  const { top, bottom } = await edges(panel(page))
  const [closed, now] = await page.evaluate(() => {
    const root = document.documentElement
    const height = root.scrollHeight
    return [height - Number.parseFloat(getComputedStyle(document.body).paddingBottom), height]
  })
  expect(now - closed).toBe(bottom - top)

  // What focus goes to is scrolled clear of it, by the browser.
  await page.evaluate(() => {
    const button = document.querySelector('ul')!.parentElement!.appendChild(document.createElement('button'))
    button.textContent = 'Far down'
    button.style.cssText = 'display: block; margin-block-start: 600px'
    window.scrollTo(0, 0)
    button.focus()
  })
  await expect.poll(async () => (await edges(page.getByRole('button', { name: 'Far down' }))).bottom).toBeLessThanOrEqual(top)
})

test('over an on-screen keyboard it is on the keyboard, and never taller than what is left', async ({ page }) => {
  await open(page, 390, 844)
  // With a note over the box, there is something to scroll away.
  await notesOn(page, 3).click()
  /** The phone's keyboard, which takes a part of what is seen and leaves the window as tall as it was. */
  const keyboard = (tall: number) =>
    page.evaluate((height) => {
      Object.defineProperty(window.visualViewport!, 'height', { configurable: true, get: () => window.innerHeight - height })
      window.visualViewport!.dispatchEvent(new Event('resize'))
    }, tall)
  // With nobody writing in it, it is somebody else's keyboard.
  await keyboard(340)
  expect((await edges(panel(page))).bottom).toBe(844)

  await panel(page).getByRole('textbox').focus()
  await expect.poll(async () => (await edges(panel(page))).bottom).toBe(844 - 340)
  await keyboard(600)
  await expect.poll(async () => (await edges(panel(page))).bottom).toBe(844 - 600)
  expect((await edges(panel(page))).top).toBeGreaterThanOrEqual(0)
  // What is being written is seen in what is left of the panel.
  const [box, body] = await Promise.all([edges(panel(page).getByRole('textbox')), edges(panel(page).locator('> [class*="_body"]'))])
  expect(box.top).toBeGreaterThanOrEqual(body.top)
  expect(box.top).toBeLessThan(body.bottom - 20)
  await keyboard(0)
  await expect.poll(async () => (await edges(panel(page))).bottom).toBe(844)
})

test('from 1280 px it is at the end of the window, as tall as that', async ({ page }) => {
  await open(page, 1279)
  await notesOn(page, 1).click()
  expect((await edges(panel(page))).left).toBe(0)
  await page.setViewportSize({ width: 1280, height: 800 })
  const { left, right, top, bottom } = await edges(panel(page))
  expect([right, top, bottom]).toEqual([await across(page), 0, 800])
  expect(right - left).toBe(304)
  // Not at the foot any more, so a toast is there and the page is no longer for it.
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).paddingBottom)).toBe('0px')
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--fgd-docked-foot'))).toBe('')
})

test('it isn’t printed', async ({ page }) => {
  await open(page, 1280)
  await notesOn(page, 3).click()
  await page.emulateMedia({ media: 'print' })
  await expect(panel(page)).toBeHidden()
})

test('notes makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    portals: true,
    prepare: async ({ preview }) => {
      await preview.getByRole('button', { name: 'Notes on Bed 3' }).click()
      await expect(panel(page)).toBeVisible()
    },
  })
})
