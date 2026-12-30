import { readdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { crampedInArabic, expectMirrored, follow, measure, start, turnRightToLeft } from './mirror'

/*
 * Every demo mirrors (spec §7, A8: "Render with dir="rtl""): each is opened
 * left to right and right to left, at a desktop and a phone width, and laid
 * over its mirror image (mirror.ts). Every email component's parity email
 * (../parity) is compared the same way, at the email's two widths. A new
 * demo or email is covered as soon as it is there. With the page in Arabic,
 * no heading of a demo may be set so tight that its lines cross. What opens,
 * and what the arrow keys do, is checked below on the components that have
 * it, and what no demo shows on a page in Arabic of this folder's own
 * (page.tsx). A passage in an email of the other direction is compared with
 * itself in an email of its own (email/passage.tsx).
 */
const docs = path.join(import.meta.dirname, '../(lib)')

/** Every demo's route, by its page's: `/forms/slider` → its demos. */
const pages = readdirSync(docs, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\/demos\/[^/]+\/page\.tsx$/.test(file) && !file.startsWith('email/'))
  .map((file) => `/${path.dirname(file)}`)
  .sort()

/** The demos of each component's page. */
const byComponent = Map.groupBy(pages, (route) => route.split('/demos/')[0])

async function both(browser: Browser, baseURL: string | undefined, width: number, check: (pages: { ltr: Page; rtl: Page }) => Promise<void>) {
  const contexts = await Promise.all(
    (['ltr', 'rtl'] as const).map(async (direction) => {
      const context = await browser.newContext({ baseURL, viewport: { width, height: 900 }, reducedMotion: 'reduce' })
      if (direction === 'rtl') await turnRightToLeft(context)
      return context
    })
  )
  const [ltr, rtl] = await Promise.all(contexts.map((context) => context.newPage()))
  await check({ ltr, rtl })
  await Promise.all(contexts.map((context) => context.close()))
}

for (const [component, routes] of byComponent) {
  for (const width of [1280, 390]) {
    test(`${component} mirrors right to left at ${width}px`, async ({ browser, baseURL }) => {
      test.setTimeout(routes.length * 30 * 1000)
      await both(browser, baseURL, width, async ({ ltr, rtl }) => {
        await Promise.all([ltr, rtl].map((page) => start(page, component)))
        for (const route of routes) {
          await Promise.all([ltr, rtl].map((page) => follow(page, route)))
          expectMirrored(await measure(ltr), await measure(rtl), route)
          expect.soft(await crampedInArabic(rtl), `${route} in Arabic: headings set solid`).toEqual([])
        }
      })
    })
  }
}

/** A popup of each kind, by a demo whose first trigger opens it. */
const popups = [
  { route: '/overlays/menu/demos/actions', width: 1280 },
  { route: '/overlays/menubar/demos/survey', width: 1280 },
  { route: '/overlays/dialog/demos/rename', width: 1280 },
  { route: '/forms/select/demos/states', width: 1280 },
  { route: '/forms/combobox/demos/states', width: 1280 },
  { route: '/navigation/nav-drawer/demos/drawer', width: 390 },
  { route: '/navigation/navigation-bar/demos/header', width: 1280 },
  { route: '/page/section-bar/demos/guide', width: 390 },
  { route: '/navigation/table-of-contents/demos/bar', width: 390 },
  { route: '/overlays/search-dialog/demos/basic', width: 1280 },
]
for (const { route, width } of popups) {
  test(`what ${route} opens mirrors right to left`, async ({ browser, baseURL }) => {
    await both(browser, baseURL, width, async ({ ltr, rtl }) => {
      for (const page of [ltr, rtl]) {
        await start(page, route.split('/demos/')[0])
        await follow(page, route)
        const trigger = page.getByRole('main').locator('[aria-haspopup]:visible, [role="combobox"]:visible').first()
        await trigger.click()
        await expect(page.locator('[data-open]:visible, [role="dialog"]:visible').first()).toBeVisible()
        await page.mouse.move(0, 0)
        await page.waitForTimeout(300)
      }
      expectMirrored(await measure(ltr), await measure(rtl), route)
    })
  })
}

test('a submenu opens toward the end side, by the arrow key that points there', async ({ browser, baseURL }) => {
  await both(browser, baseURL, 1280, async ({ ltr, rtl }) => {
    for (const page of [ltr, rtl]) {
      await start(page, '/overlays/menu')
      await follow(page, '/overlays/menu/demos/actions')
      await page.getByRole('main').locator('[aria-haspopup]:visible').first().click()
      await page.getByRole('menu').locator('[aria-haspopup]').first().focus()
      await page.keyboard.press(page === rtl ? 'ArrowLeft' : 'ArrowRight')
      await expect(page.getByRole('menu')).toHaveCount(2)
      const [menu, submenu] = await Promise.all([0, 1].map(async (index) => (await page.getByRole('menu').nth(index).boundingBox())!))
      if (page === rtl) expect(submenu.x + submenu.width).toBeLessThan(menu.x + menu.width / 2)
      else expect(submenu.x).toBeGreaterThan(menu.x + menu.width / 2)
    }
    expectMirrored(await measure(ltr), await measure(rtl), 'the submenu')
  })
})

for (const [kind, first, second] of [['bars', 'Parkside', 'Riverbend'], ['lines', '2020', '2021']]) {
  test(`in right-to-left ${kind}, ArrowLeft steps to the next category`, async ({ browser, baseURL }) => {
    await both(browser, baseURL, 1280, async ({ rtl: page }) => {
      await start(page, '/data/chart')
      await follow(page, `/data/chart/demos/${kind}`)
      const label = page.locator('[class*="_tooltipLabel"]')
      await page.locator('.recharts-surface[tabindex="0"]:visible').first().focus()
      await expect(label).toHaveText(first)
      await page.keyboard.press('ArrowLeft')
      await expect(label).toHaveText(second)
      await page.keyboard.press('ArrowRight')
      await expect(label).toHaveText(first)
    })
  })
}

test.describe('on a page in Arabic', () => {
  test.beforeEach(({ page }) => page.goto('/rtl'))

  test('the titles no demo shows open their lines', async ({ page }) => {
    const titles = await page.getByRole('heading').filter({ hasNotText: 'Community garden' }).all()
    expect(titles).toHaveLength(3)
    for (const title of titles) {
      const leadings = await title.evaluate((heading) =>
        [heading, ...heading.querySelectorAll('span')].map((element) => {
          const { lineHeight, fontSize } = getComputedStyle(element)
          return parseFloat(lineHeight) / parseFloat(fontSize)
        })
      )
      for (const leading of leadings) expect(leading).toBeCloseTo(1.375, 2)
    }
  })

  test('a passage in another language takes its own leading', async ({ page }) => {
    const passage = page.getByRole('heading', { name: 'Community garden' })
    const leading = await passage.evaluate((heading) => {
      const { lineHeight, fontSize } = getComputedStyle(heading)
      return parseFloat(lineHeight) / parseFloat(fontSize)
    })
    expect(leading).toBeCloseTo(1.1, 2)
  })

  for (const lang of ['ar', 'he']) {
    test(`a highlight’s bars are where its words begin and end: ${lang}`, async ({ page }) => {
      const at = await page.locator(`p[lang="${lang}"] mark`).evaluate((mark) => {
        const words = mark.firstChild as Text
        const letter = (index: number) => {
          const range = document.createRange()
          range.setStart(words, index)
          range.setEnd(words, index + 1)
          return range.getBoundingClientRect()
        }
        const { left, right } = mark.getBoundingClientRect()
        const { borderLeftWidth, borderRightWidth } = getComputedStyle(mark)
        return { left, right, bars: [borderLeftWidth, borderRightWidth], first: letter(0).right, last: letter(words.length - 1).left, lines: mark.getClientRects().length }
      })
      expect(at.lines).toBe(1)
      // The first letter is against the bar at the right, the last against the one at the left.
      expect(at.bars).toEqual(['2px', '2px'])
      expect(Math.abs(at.right - 2 - at.first)).toBeLessThan(1)
      expect(Math.abs(at.left + 2 - at.last)).toBeLessThan(1)
    })
  }

  test('a plot kept left to right sits in a figure that reads right to left', async ({ page }) => {
    const chart = page.getByTestId('time')
    const years = chart.locator('[class*="_plotBars"] [class*="_categoryTick"]')
    await expect(years.first()).toBeVisible()
    const [first, last, figure, caption] = await Promise.all(
      [years.filter({ hasText: '2021' }).first(), years.filter({ hasText: '2025' }).first(), chart, chart.getByText('تضاعف').first()].map((part) => part.boundingBox())
    )
    // Time runs to the right; the caption starts there.
    expect(first!.x).toBeLessThan(last!.x)
    expect(Math.abs(caption!.x + caption!.width - (figure!.x + figure!.width))).toBeLessThanOrEqual(1)
    // The value axis is on the left, and its title over it, still in the text's direction.
    const title = chart.locator('[class*="_axisTitle"]').first()
    await expect(title).toHaveCSS('direction', 'rtl')
    const titleStart = await title.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return range.getBoundingClientRect().left
    })
    expect(Math.abs(titleStart - figure!.x)).toBeLessThanOrEqual(1)

    // The keys follow the axis, and the tooltip the text.
    const tooltip = chart.locator('[class*="_tooltip"][dir]')
    await chart.locator('.recharts-surface[tabindex="0"]:visible').focus()
    await expect(tooltip).toContainText('2021')
    await page.keyboard.press('ArrowRight')
    await expect(tooltip).toContainText('2022')
    await expect(tooltip).toHaveAttribute('dir', 'rtl')
  })
})

/*
 * What a server writes and what the browser does are the same number, or
 * React draws the page again. By itself Safari has other digits for Arabic,
 * and a browser in French writes Haitian Creole in French, which a server in
 * English doesn't.
 */
test.describe('in a browser in French', () => {
  test.use({ locale: 'fr-FR' })

  for (const { language, visitors, gift, sent, typed, shown } of [
    { language: 'ar', visitors: 'عدد الزوار', gift: 'التبرع', sent: ['1,234', '1,234.50'], typed: ['٥٦٧', '١٢٫٥'], shown: ['567', '12.50'] },
    { language: 'ht', visitors: 'Vizitè', gift: 'Don', sent: ['1\u202f234', '1\u202f234,50'], typed: ['567', '12,5'], shown: ['567', '12,50'] },
    { language: 'bn', visitors: 'দর্শনার্থী', gift: 'দান', sent: ['১,২৩৪', '১,২৩৪.৫০'], typed: ['৫৬৭', '১২.৫'], shown: ['৫৬৭', '১২.৫০'] },
  ]) {
    test(`a number is as the server wrote it, and is read as it is typed: ${language}`, async ({ page }) => {
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
      const html = await (await page.request.get('/rtl')).text()
      await page.goto('/rtl')
      const form = page.getByTestId(language)
      const boxes = [visitors, gift].map((name) => form.getByRole('textbox', { name }))
      const posted = () => form.evaluate((element) => Object.fromEntries(new FormData(element as HTMLFormElement)))
      // The plain values come with the page's script.
      await expect.poll(posted).toEqual({ visitors: '1234', gift: '1234.50' })
      for (const [index, box] of boxes.entries()) {
        expect(html).toContain(`value="${sent[index]}"`)
        await expect(box).toHaveValue(sent[index])
      }
      expect(problems).toEqual([])

      for (const [index, box] of boxes.entries()) {
        await box.fill('')
        await box.pressSequentially(typed[index])
        await box.blur()
        await expect(box).toHaveValue(shown[index])
      }
      expect(await posted()).toEqual({ visitors: '567', gift: '12.50' })
    })
  }
})

test('a map keeps its places right to left: east stays right', async ({ browser, baseURL }) => {
  await both(browser, baseURL, 1280, async ({ ltr, rtl }) => {
    const places: number[][] = []
    for (const page of [ltr, rtl]) {
      await start(page, '/data/map')
      await follow(page, '/data/map/demos/drawing')
      places.push(
        await page.locator('[style*="--map-x"]').evaluateAll((all) => {
          const frame = all[0].parentElement!.getBoundingClientRect()
          return all.map((element) => {
            const { x, width } = element.getBoundingClientRect()
            return Math.round(x + width / 2 - frame.x)
          })
        })
      )
    }
    expect(places[1].length).toBeGreaterThan(0)
    places[1].forEach((x, index) => expect(Math.abs(x - places[0][index])).toBeLessThanOrEqual(1))
  })
})

for (const passage of [
  { own: 'english', other: 'english-in-arabic' },
  { own: 'arabic', other: 'arabic-in-english' },
]) {
  for (const width of [600, 360]) {
    test(`the passage ${passage.other} lays out as in an email of its own at ${width}px`, async ({ browser, baseURL }) => {
      const context = await browser.newContext({ baseURL, viewport: { width, height: 900 } })
      await context.route(/jsdelivr/, (route) => route.abort())
      const [own, other] = [await context.newPage(), await context.newPage()]
      await own.goto(`/rtl/email/${passage.own}`)
      await other.goto(`/rtl/email/${passage.other}`)
      expectMirrored(await measure(own, '[data-passage]'), await measure(other, '[data-passage]'), passage.other)
      await context.close()
    })
  }
}

const emails = readdirSync(path.join(import.meta.dirname, '../parity'), { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('/email/rtl/route.tsx'))
  .map((file) => file.split('/')[0])
  .sort()

for (const component of emails) {
  for (const width of [600, 360]) {
    test(`the ${component} email mirrors right to left at ${width}px`, async ({ browser, baseURL }) => {
      test.setTimeout(2 * 60 * 1000)
      const context = await browser.newContext({ baseURL, viewport: { width, height: 900 } })
      const [ltr, rtl] = [await context.newPage(), await context.newPage()]
      // The system faces, the same in both: nothing here waits on the network.
      await context.route(/jsdelivr/, (route) => route.abort())
      await ltr.goto(`/parity/${component}/email`)
      await rtl.goto(`/parity/${component}/email/rtl`)
      expectMirrored(await measure(ltr), await measure(rtl), component)
      await context.close()
    })
  }
}
