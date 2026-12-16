import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

async function openDemo(page: Page) {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // The Demo's preview surface, the container the rendered demo sits in, without its
  // code (a CSS Module class, whose local name is stable across builds).
  const preview = demo.locator('[class*="_preview"]').first()

  const carousel = preview.getByRole('region', { name: 'Similar species' })
  const track = carousel.getByRole('region', { name: 'Slides' })
  const slide = (n: number) => track.getByRole('listitem').nth(n - 1)
  // How far slide n's start sits from the track's snap line (the start of its scrollport,
  // less any scroll padding), polled until the scroll comes to rest.
  const fromSnapLine = (n: number) => () =>
    slide(n).evaluate((element) => {
      const scroller = element.closest<HTMLElement>('[role="region"]')!
      const padding = parseFloat(getComputedStyle(scroller).scrollPaddingInlineStart) || 0
      const line = scroller.getBoundingClientRect().left + scroller.clientLeft + padding
      return element.getBoundingClientRect().left - line
    })
  const count = (n: number) => carousel.getByText(new RegExp(`^${n}\\s*of\\s*6$`))
  // Slide n is at rest on the snap line and the polite count names it. The first slide
  // rests where the scroll starts instead, one gap before the snap line.
  const settlesOn = async (n: number) => {
    if (n === 1) await expect.poll(() => track.evaluate((element) => element.scrollLeft)).toBeLessThanOrEqual(1)
    else await expect.poll(fromSnapLine(n)).toBeCloseTo(0, 0)
    await expect(count(n)).toBeVisible()
  }
  return {
    pageErrors,
    preview,
    carousel,
    track,
    slide,
    count,
    settlesOn,
    previous: carousel.getByRole('button', { name: 'Previous' }),
    next: carousel.getByRole('button', { name: 'Next' }),
  }
}

test('cards labels both carousels, their slides and the count', async ({ page }) => {
  const { pageErrors, preview, carousel, track, slide, count, previous, next } =
    await openDemo(page)

  for (const [name, total] of [['Similar species', 6], ['Related stories', 5]] as const) {
    const region = preview.getByRole('region', { name })
    const slides = region.getByRole('region', { name: 'Slides' }).getByRole('listitem')
    await expect(slides).toHaveCount(total)
  }
  await expect(slide(1).getByRole('link', { name: 'Hermit Thrush' })).toBeVisible()
  // The header is the carousel's own heading.
  await expect(carousel.getByRole('heading', { name: 'Similar Species' })).toBeVisible()

  // At rest on the first slide: the count says so politely and only Next is offered.
  await expect(count(1)).toHaveAttribute('aria-live', 'polite')
  await expect(previous).toBeHidden()
  await expect(next).toBeVisible()
  expect(await track.evaluate((element) => element.scrollLeft)).toBe(0)

  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

test('cards brings each slide to rest on the snap line with Next and Previous', async ({ page }) => {
  const { pageErrors, track, slide, settlesOn, previous, next } = await openDemo(page)

  await next.click()
  await settlesOn(2)
  expect(await track.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  await expect(previous).toBeVisible()
  // The snap line is one slide gap inside the start edge rule: slide 2 rests clear of the
  // rule and slide 1 ends exactly at it, no sliver showing.
  const clearance = await slide(1).evaluate((element) => {
    const scroller = element.closest<HTMLElement>('[role="region"]')!
    const start = scroller.getBoundingClientRect().left + scroller.clientLeft
    return {
      padding: parseFloat(getComputedStyle(scroller).scrollPaddingInlineStart),
      gap: parseFloat(getComputedStyle(element.parentElement!).columnGap),
      previousEnd: element.getBoundingClientRect().right - start,
    }
  })
  expect(clearance.padding).toBeGreaterThan(0)
  expect(clearance.padding).toBe(clearance.gap)
  expect(clearance.previousEnd).toBeCloseTo(0, 0)

  await next.click()
  await settlesOn(3)

  await previous.click()
  await settlesOn(2)
  await previous.click()
  await settlesOn(1)
  await expect(previous).toBeHidden()

  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

test('cards moves by keyboard: Enter and Space on the buttons, arrows, Home and End on the track', async ({ page }) => {
  const { pageErrors, carousel, track, settlesOn, count, previous, next } = await openDemo(page)

  await next.focus()
  await page.keyboard.press('Enter')
  await settlesOn(2)
  await page.keyboard.press('Space')
  await settlesOn(3)
  await previous.focus()
  await page.keyboard.press('Enter')
  await settlesOn(2)

  await track.focus()
  await expect(track).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await settlesOn(3)
  await page.keyboard.press('ArrowLeft')
  await settlesOn(2)

  // End reaches the last slide: the scroll is at its end, the count says so and Next is
  // omitted (its space kept) while focus stays on the track.
  await page.keyboard.press('End')
  await expect(count(6)).toBeVisible()
  await expect
    .poll(() =>
      track.evaluate((element) => element.scrollWidth - element.clientWidth - element.scrollLeft),
    )
    .toBeLessThanOrEqual(1)
  await expect(next).toBeHidden()
  await expect(previous).toBeVisible()
  await expect(track).toBeFocused()

  await page.keyboard.press('Home')
  await settlesOn(1)
  await expect(previous).toBeHidden()
  await expect(next).toBeVisible()

  // Next pressed to the end hides itself: the focus moves to Previous, never to the page's top.
  // (The last slides can't reach the snap line, so each press waits for the count to move; it jumps to 6 at the end.)
  await next.focus()
  for (let press = 0; press < 6 && (await next.isVisible()); press += 1) {
    const before = await carousel.getByText(/^\d\s*of\s*6$/).textContent()
    await page.keyboard.press('Enter')
    await expect.poll(() => carousel.getByText(/^\d\s*of\s*6$/).textContent()).not.toBe(before)
  }
  await expect(count(6)).toBeVisible()
  await expect(next).toBeHidden()
  await expect(previous).toBeFocused()

  expect(pageErrors, 'the demo should mount without uncaught errors').toEqual([])
})

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1280]) {
    test.describe(`at ${width}px in ${colorScheme} mode`, () => {
      // Tall enough that the preview is on screen whole.
      test.use({ viewport: { width, height: 1400 }, colorScheme, reducedMotion: 'reduce' })

      test('cards matches its screenshot', { tag: '@screenshot' }, async ({ page }) => {
        await page.goto(route)
        const demo = page.locator('.demo').first()
        // The demo's code loads after the page, and replaces the loading
        // fallback. The tabs are disabled until then, so wait for them before interacting.
        await expect(
          demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
        ).toHaveCount(0, { timeout: 30000 })
        // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
        await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
        // The Demo's preview surface, the container the rendered demo sits in, without its
        // code (a CSS Module class, whose local name is stable across builds).
        const preview = demo.locator('[class*="_preview"]').first()
        await page.evaluate(() => document.fonts.ready)

        await expect(preview).toHaveScreenshot(`cards-${width}-${colorScheme}.png`)
      })
    })
  }
}
