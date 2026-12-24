import { expect, test, type Page } from '@playwright/test'

/*
 * What the App Layout's frame holds at every width: the same margin at the
 * page's start and its end, the Navigation Bar in line with it, room in it
 * for a control that hangs off the page, no scrolling of a page shorter than
 * its window, and a stand-in exactly where the next page will be. Each demo
 * is on its preview route, a page of its own.
 */
const demo = (name: string) => `/preview/page/app-layout/demos/${name}`

/** The safe margin: 24 px, then the system's own page margin. */
const marginAt = (width: number) => (width < 768 ? 24 : width < 1024 ? 32 : 40)

async function open(page: Page, name: string, dir: 'ltr' | 'rtl' = 'ltr') {
  await page.goto(demo(name))
  await expect(page.getByRole('main')).toBeVisible()
  // Hydrated: until then a menu opens nothing.
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
  if (dir === 'rtl') await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'))
}

/** How far the page is to scroll, each way. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const root = document.documentElement
    return { across: root.scrollWidth - root.clientWidth, down: root.scrollHeight - root.clientHeight }
  })

/**
 * From the body's start edge and to its end one, by the writing direction: the
 * bar's box, the columns' and the page's. The body is the window less the
 * scrollbar's gutter, which is always reserved.
 */
const edges = (page: Page) =>
  page.evaluate(() => {
    const body = document.body.getBoundingClientRect()
    const rtl = getComputedStyle(document.documentElement).direction === 'rtl'
    const of = (element: Element) => {
      const { left, right } = element.getBoundingClientRect()
      const [before, after] = [left - body.left, body.right - right]
      return rtl ? { start: after, end: before } : { start: before, end: after }
    }
    const main = document.querySelector('main')!
    const columns = [...main.parentElement!.children].filter((column) => column.getClientRects().length > 0)
    return {
      across: body.width,
      bar: of(document.querySelector('header a[aria-label$=" home"]')!.parentElement!),
      first: of(columns[0]),
      last: of(columns[columns.length - 1]),
      main: of(main),
    }
  })

for (const dir of ['ltr', 'rtl'] as const) {
  test(`the page has the same margin at both sides, and the bar's, at every width, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    for (const name of ['workspace', 'document']) {
      await open(page, name, dir)
      for (const width of [320, 390, 479, 480, 767, 768, 1023, 1024, 1280, 1360, 1400, 1440, 1600, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        const { across, bar, first, last, main } = await edges(page)
        const at = `${name} at ${width} px`
        // Past the frame's cap what is over is split between the two sides.
        const margin = marginAt(width) + Math.max(0, (across - 2 * marginAt(width) - 1360) / 2)
        expect.soft(first.start, `${at}: the start`).toBeCloseTo(margin, 0)
        expect.soft(last.end, `${at}: the end`).toBeCloseTo(margin, 0)
        expect.soft(bar.start, `${at}: the bar's start`).toBeCloseTo(first.start, 0)
        expect.soft(bar.end, `${at}: the bar's end`).toBeCloseTo(last.end, 0)
        // Beside the sidebar's 240 px, and before the contents' 240, the same margin again.
        if (width >= 1024) expect.soft(main.start - first.start, `${at}: beside the sidebar`).toBeCloseTo(240 + marginAt(width), 0)
        if (width >= 1440 && name === 'document') expect.soft(main.end - last.end, `${at}: beside the contents`).toBeCloseTo(240 + marginAt(width), 0)
        expect.soft((await overflow(page)).across, `${at}: scrolls sideways`).toBeLessThanOrEqual(0)
      }
    }
  })
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`a ⋮ hangs in the margin, whole, and is 44 px to a finger, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 })
    await open(page, 'workspace', dir)
    const more = page.getByRole('button', { name: 'More actions' })
    for (const width of [320, 390, 480, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await more.scrollIntoViewIfNeeded()
      const { drawn, tap, tall } = await more.evaluate((button) => {
        const rtl = getComputedStyle(button).direction === 'rtl'
        const body = document.body.getBoundingClientRect()
        const { left, right, top, bottom, height } = button.getBoundingClientRect()
        // The edge it hangs from is its own start edge.
        const host = rtl ? right : left
        const outward = (x: number) => (rtl ? host - x : x - host)
        const hits: number[] = []
        for (let x = body.left + 0.5; x < body.right; x += 1) {
          if (button.contains(document.elementFromPoint(x, (top + bottom) / 2))) hits.push(outward(x))
        }
        return {
          drawn: { past: outward(rtl ? left : right), room: rtl ? host - body.left : body.right - host },
          tap: { to: Math.max(...hits), wide: hits.length },
          tall: height,
        }
      })
      const margin = marginAt(width)
      expect.soft(drawn.past, `${width} px: drawn inside the margin`).toBeLessThanOrEqual(Math.min(margin, drawn.room))
      // 44 px, or 45 where its edges fall between pixels.
      expect.soft(tap.wide, `${width} px: the tap area`).toBeGreaterThanOrEqual(44)
      expect.soft(tap.wide, `${width} px: the tap area`).toBeLessThanOrEqual(45)
      // As far out as the margin goes, to the pixel, and the rest of it inward over what the ⋮ hangs from.
      expect.soft(Math.abs(tap.to + 0.5 - margin), `${width} px: outward`).toBeLessThanOrEqual(1)
      expect.soft(tall, `${width} px: its height`).toBeGreaterThanOrEqual(44)
    }
  })
}

test('the drawer’s bar lies over the header’s', async ({ page }) => {
  for (const width of [320, 390, 480]) {
    await page.setViewportSize({ width, height: 844 })
    await open(page, 'workspace')
    const logo = (scope: ReturnType<Page['getByRole']>) => scope.getByRole('link', { name: 'Community Garden home' }).evaluate((link) => link.getBoundingClientRect().x)
    const header = await logo(page.getByRole('banner'))
    await page.getByRole('button', { name: 'Menu' }).click()
    const sheet = page.getByRole('dialog', { name: 'Menu' })
    await expect(sheet.getByRole('navigation', { name: 'Garden' })).toBeVisible()
    expect(await logo(sheet), `${width} px`).toBeCloseTo(header, 0)
    expect(header).toBe(24)
  }
})

test('a page shorter than its window doesn’t scroll, and the sidebar’s rule runs to its foot', async ({ page }) => {
  for (const [name, width] of [['step', 390], ['step', 1280], ['workspace', 1280]] as const) {
    await page.setViewportSize({ width, height: 1200 })
    await open(page, name)
    const { across, down } = await overflow(page)
    expect(across, `${name} at ${width} px, sideways`).toBeLessThanOrEqual(0)
    expect(down, `${name} at ${width} px`).toBe(0)
  }
  const foot = await page.getByRole('main').evaluate((main) => {
    const frame = main.parentElement!
    const rule = getComputedStyle(frame, '::before')
    return { rule: frame.getBoundingClientRect().top + Number.parseFloat(rule.height), border: rule.borderInlineEndWidth, window: window.innerHeight }
  })
  expect(foot.border).toBe('1px')
  // Less the two grounds' own seams.
  expect(foot.window - foot.rule).toBeLessThanOrEqual(2)
})

test('a step is a narrow column in the middle; an app can set its own width', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await open(page, 'step')
  const column = page.getByRole('heading', { level: 1 }).locator('xpath=ancestor::main/*[last()]')
  const box = (await column.boundingBox())!
  expect(box.width).toBe(480)
  expect(box.x + box.width / 2).toBeCloseTo((await edges(page)).across / 2, 0)

  await open(page, 'workspace')
  const wide = () => page.getByRole('main').evaluate((main) => main.lastElementChild!.getBoundingClientRect().width)
  expect(await wide()).toBe(768)
  await page.getByRole('main').evaluate((main) => main.parentElement!.parentElement!.style.setProperty('--fgd-page-width', 'calc(36 * var(--fgd-rem))'))
  expect(await wide()).toBe(576)
})

test('the line of contents covers both margins, and a link lands clear of it', async ({ page }) => {
  for (const [width, dir] of [[390, 'ltr'], [900, 'rtl'], [1100, 'ltr'], [1100, 'rtl']] as const) {
    await page.setViewportSize({ width, height: 500 })
    await open(page, 'document', dir)
    const line = await page.getByRole('main').evaluate((main) => {
      const body = document.body.getBoundingClientRect()
      const { left, right } = main.firstElementChild!.getBoundingClientRect()
      const [before, after] = [left - body.left, body.right - right]
      return getComputedStyle(main).direction === 'rtl' ? { start: after, end: before } : { start: before, end: after }
    })
    // Beside the sidebar it starts at the rule between them.
    expect(line, `${width} px, ${dir}`).toEqual({ start: width < 1024 ? 0 : 40 + 240, end: 0 })

    const heading = page.getByRole('heading', { name: 'Joining' })
    await page.getByRole('button', { name: /Contents/ }).click()
    await page.getByRole('dialog', { name: 'Contents' }).getByRole('link', { name: 'Joining' }).click()
    // The line's 57 px, and 16 more; the browser scrolls there smoothly.
    await expect.poll(() => heading.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(57 + 16)
  }
})

for (const width of [1500, 1100, 390]) {
  test(`what stands in for the next page is where that page will be, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await open(page, 'pending')
    const follow = async (name: string) => {
      if (width < 1024) await page.getByRole('button', { name: 'Menu' }).click()
      const pages = width < 1024 ? page.getByRole('dialog', { name: 'Menu' }) : page.getByRole('navigation', { name: 'Garden' })
      await pages.getByRole('link', { name }).click()
    }
    /** The title that can be seen, and whether it is over a page still on its way. */
    const title = () =>
      page.evaluate(() => {
        const heading = [...document.querySelectorAll('main h1')].find((one) => getComputedStyle(one).visibility === 'visible')!
        return { text: heading.textContent, top: Math.round(heading.getBoundingClientRect().top), waiting: document.querySelector('main [aria-busy=true]') !== null }
      })
    // To a page with contents over it, or beside it, and to one without; from the top of a page, and by a link at the foot of one.
    for (const [to, link] of [
      ['The garden’s history', undefined],
      ['Garden rules', 'the rules'],
      ['Your details', undefined],
    ] as const) {
      if (link) {
        await page.getByRole('main').getByRole('link', { name: link }).click()
        expect(await page.evaluate(() => window.scrollY), 'the link is far down').toBeGreaterThan(200)
      } else {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
        await follow(to)
      }
      await expect.poll(async () => (await title()).text).toBe(to)
      const before = await title()
      expect(before.waiting, `${to}, on its way`).toBe(true)
      await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
      expect(await title(), to).toEqual({ ...before, waiting: false })
      expect(await page.evaluate(() => window.scrollY)).toBe(0)
      // And it is where the layout says that pages begin.
      const start = await page.getByRole('main').evaluate((main) => {
        const ruler = document.createElement('div')
        ruler.style.cssText = 'position: absolute; block-size: var(--fgd-page-start)'
        main.append(ruler)
        const { height } = ruler.getBoundingClientRect()
        ruler.remove()
        return { said: height, is: main.lastElementChild!.getBoundingClientRect().top }
      })
      expect(start.said, `${to}: --fgd-page-start`).toBeCloseTo(start.is, 0)
    }
  })
}

test('the page being left is out of reach, and as it was for whoever turns back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 })
  await open(page, 'pending')
  const pages = page.getByRole('navigation', { name: 'Garden' })
  await page.getByLabel('Phone Number').fill('802 555 0142')
  await pages.getByRole('link', { name: 'Garden rules' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Garden rules')
  await expect(page.getByLabel('Phone Number')).toBeHidden()
  expect(await page.locator('input[type=tel]').evaluate((input) => input.closest('[inert]') !== null)).toBe(true)
  await pages.getByRole('link', { name: 'Your details' }).click()
  await expect(page.getByLabel('Phone Number')).toHaveValue('802 555 0142')
  await expect(page.locator('main [inert]')).toHaveCount(0)
})

for (const width of [390, 1280, 1440]) {
  test(`nothing moves as it loads, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.addInitScript(() => {
      const moved: number[] = []
      Object.assign(window, { moved })
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) moved.push((entry as PerformanceEntry & { value: number }).value)
      }).observe({ type: 'layout-shift', buffered: true })
    })
    for (const name of ['workspace', 'document', 'step']) {
      await open(page, name)
      await page.waitForTimeout(300)
      const moved = await page.evaluate(() => (window as unknown as { moved: number[] }).moved)
      expect(moved.reduce((sum, value) => sum + value, 0), name).toBe(0)
    }
  })
}

test('it keeps clear of what the device draws over the screen’s sides', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  const session = await page.context().newCDPSession(page)
  for (const dir of ['ltr', 'rtl'] as const) {
    await open(page, 'workspace', dir)
    await session.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { left: 47, right: 20 } } as never)
    const [start, end] = dir === 'ltr' ? [47, 20] : [20, 47]
    await expect.poll(async () => (await edges(page)).main).toEqual({ start: 32 + start, end: 32 + end })
    expect((await edges(page)).bar).toEqual({ start: 32 + start, end: 32 + end })
    const skip = page.getByRole('link', { name: 'Skip to main content' })
    await skip.focus()
    const shown = (await skip.boundingBox())!
    expect(dir === 'ltr' ? shown.x : (await edges(page)).across - shown.x - shown.width, 'the skip link').toBeCloseTo(32 + start, 0)
    await session.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: {} } as never)
  }
})

test('the page prints alone, across the sheet', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 900 })
  await open(page, 'document')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('navigation')).toHaveCount(0)
  const { across } = await edges(page)
  expect(await page.getByRole('main').evaluate((main) => [main, main.lastElementChild!].map((element) => element.getBoundingClientRect().width))).toEqual([across, across])
  await page.emulateMedia({ media: 'screen' })

  // While the next page is on its way it is still this one that prints.
  await open(page, 'pending')
  await page.getByRole('navigation', { name: 'Garden' }).getByRole('link', { name: 'Garden rules' }).click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('main h1').filter({ visible: true })).toHaveText('Your details')
})

/** A page of the cases (page.tsx), and the window's word that the next one has come or is called off. */
async function openCases(page: Page, query = '') {
  await page.goto(`/app-layout${query}`)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}
const tell = (page: Page, word: 'arrive' | 'back') => page.evaluate((word) => void window.dispatchEvent(new Event(word)), word)
const waiting = (page: Page) => page.locator('main [aria-busy=true]').first()
const foot = (page: Page) => page.getByRole('link', { name: 'The next one, from the foot' })

/** What of the next page's can be seen, and where: its title, and its contents, in their line or their column. */
const next = (page: Page) =>
  page.evaluate(() => {
    const top = (element: Element | undefined | null) => (element?.getClientRects().length ? Math.round(element.getBoundingClientRect().top) : null)
    const main = document.querySelector('main')!
    const heading = [...main.querySelectorAll('h1')].find((one) => one.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    const line = main.firstElementChild!
    return {
      title: [heading?.textContent, top(heading)],
      contents: line.querySelector('h1') ? null : top(line),
      column: top(main.nextElementSibling?.firstElementChild),
    }
  })

for (const { width, height } of [{ width: 390, height: 844 }, { width: 390, height: 664 }, { width: 1280, height: 700 }, { width: 1500, height: 900 }]) {
  test(`a stand-in of any height holds its place from the foot of a page, at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const query of ['', '?footer', '?tall', '?tall&footer', '?contents&footer', '?tall&contents&footer']) {
      await openCases(page, query)
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
      const before = await page.evaluate(() => ({ y: window.scrollY, tall: document.documentElement.scrollHeight }))
      await foot(page).evaluate((link: HTMLElement) => link.click())
      await expect(waiting(page)).toBeAttached()
      const during = await next(page)
      expect(during.title[0], query).toBe('Next')
      // It neither moves the page nor makes it longer, but for a line of contents over it (57 px), which the browser may make up for by scrolling as far; and it ends with the window.
      const line = query.includes('contents') && width < 1440 ? 57 : 0
      const now = await page.evaluate(() => ({ y: window.scrollY, tall: document.documentElement.scrollHeight }))
      expect(now.tall, query).toBe(before.tall + line)
      expect([before.y, before.y + line], query).toContain(now.y)
      const end = await waiting(page).evaluate((skeleton) => skeleton.closest('[class*="_standIn"]')!.getBoundingClientRect().bottom)
      expect(end, `${query}: where it ends`).toBeLessThanOrEqual(height + 0.5)
      // Nor is the footer seen under it.
      if (query.includes('footer')) await expect(page.locator('footer')).toBeHidden()
      await tell(page, 'arrive')
      await expect(waiting(page)).toHaveCount(0)
      expect(await next(page), `${query}: nothing moves as the page comes`).toEqual(during)
      if (query.includes('footer')) await expect(page.locator('footer')).toBeVisible()
    }
  })
}

test('nothing in the page being left shows through what stands in for the next', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openCases(page)
  await foot(page).evaluate((link: HTMLElement) => link.click())
  await expect(waiting(page)).toBeAttached()
  const left = await page.locator('main [class*="_leaving"]').evaluate((content) => {
    const parts = [...content.querySelectorAll('*')]
    return {
      // A disabled Button's glyph, a Table's cue and a Scroll Area's edge, each of which says so of itself.
      visible: parts.filter((part) => getComputedStyle(part).visibility === 'visible' && part.getClientRects().length > 0).length,
      seen: parts.filter((part) => part.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((part) => part.outerHTML.slice(0, 120)),
    }
  })
  expect(left.visible, 'parts that say they are visible').toBeGreaterThanOrEqual(3)
  expect(left.seen).toEqual([])
  // On paper it is still the page.
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('heading', { name: 'Long' })).toBeVisible()
  expect(await page.getByRole('heading', { name: 'Long', includeHidden: true }).evaluate((title) => title.checkVisibility({ opacityProperty: true }))).toBe(true)
})

test('focus is never lost as pages change, and never taken', async ({ page }) => {
  // So that the page is at the link as it takes focus, and not on its way there.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const focused = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent || document.activeElement?.tagName)
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 700 })
    // The browser's to place as the app opens.
    await openCases(page)
    expect(await focused(), `${width} px`).not.toBe('cases-main')

    // From a link in the page, by keyboard: to the page itself, without scrolling; and on from there into the next one.
    await foot(page).focus()
    const y = await page.evaluate(() => window.scrollY)
    expect(y).toBeGreaterThan(500)
    await page.keyboard.press('Enter')
    await expect(waiting(page)).toBeAttached()
    expect(await focused(), `${width} px, waiting`).toBe('cases-main')
    expect(await page.evaluate(() => window.scrollY)).toBe(y)
    await tell(page, 'arrive')
    await expect(waiting(page)).toHaveCount(0)
    expect(await focused(), `${width} px, there`).toBe('cases-main')
    await page.keyboard.press('Tab')
    expect(await focused()).toBe('The first link')

    // From something that goes with the stand-in.
    await openCases(page)
    await foot(page).press('Enter')
    await page.getByRole('link', { name: 'All pages' }).focus()
    await tell(page, 'arrive')
    await expect.poll(focused, `${width} px, from the stand-in`).toBe('cases-main')

    // From a menu in the page, whose button has gone out of reach by the time it closes.
    await openCases(page)
    await page.getByRole('button', { name: 'Go To' }).click()
    await page.getByRole('menuitem', { name: 'The next one' }).click()
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect.poll(focused, `${width} px, from a menu`).toBe('cases-main')

    // What they have moved to meanwhile is theirs.
    await openCases(page)
    await foot(page).press('Enter')
    await page.getByRole('button', { name: 'Account' }).focus()
    await tell(page, 'arrive')
    await expect(waiting(page)).toHaveCount(0)
    await page.waitForTimeout(100)
    expect(await focused(), `${width} px, moved on`).toBe('Account')
  }
  // Whoever tabs on out of the page, to the browser's own controls, is let go: the window no longer has the focus then.
  await openCases(page)
  await foot(page).press('Enter')
  await page.getByRole('link', { name: 'All pages' }).focus()
  await page.evaluate(() => Object.assign(document, { hasFocus: () => false }))
  await page.keyboard.press('Tab')
  // Though the page changes under them: the words that say it is loading come a second in.
  await expect(page.locator('main [role=status]')).toHaveText('Loading the next page…')
  await page.waitForTimeout(100)
  expect(await page.evaluate(() => document.activeElement === document.body), 'out of the page').toBe(true)

  // And so is the link in the sidebar that they followed.
  await page.setViewportSize({ width: 1280, height: 700 })
  await openCases(page)
  await page.getByRole('navigation', { name: 'Pages' }).getByRole('link', { name: 'Next page' }).press('Enter')
  await expect(waiting(page)).toBeAttached()
  await tell(page, 'arrive')
  await expect(waiting(page)).toHaveCount(0)
  await page.waitForTimeout(100)
  expect(await focused()).toBe('Next page')
})

/*
 * In Chromium this proves that the page being left keeps its height, and that
 * the browser is not told to keep the place in one part of the page and not in
 * another. It does not prove the same of a rule on the whole of it: there
 * Chromium comes out right and Firefox 57 px off, and the suite has no
 * Firefox. test/app-layout-anchoring.test.js in the package keeps such a rule
 * out of the stylesheets instead.
 */
test('whoever turns back is where they were, though a line of contents came and went', async ({ page }) => {
  for (const width of [390, 900, 1100]) {
    await page.setViewportSize({ width, height: 600 })
    for (const from of [60, 200, 400, 900]) {
      await openCases(page, '?contents')
      // As they scroll, and not as a script does: the browser then has something to keep in place.
      await page.mouse.move(width / 2 + 100, 300)
      await page.mouse.wheel(0, from)
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(from)
      const place = () => page.evaluate(() => [window.scrollY, Math.round(document.querySelector('main [class*="_content"] h1')!.getBoundingClientRect().top)])
      const before = await place()
      await foot(page).evaluate((link: HTMLElement) => link.click())
      await expect(waiting(page)).toBeAttached()
      // A frame or two, for the browser to make up for what came.
      await page.waitForTimeout(100)
      await tell(page, 'back')
      await expect(waiting(page)).toHaveCount(0)
      await page.waitForTimeout(100)
      expect(await place(), `${width} px, from ${from}`).toEqual(before)
    }
  }
})

test('--fgd-page-header is the header’s height, whatever the header', async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 700 })
    for (const header of ['bar', 'none', 'utility']) {
      await openCases(page, `?header=${header}`)
      const { said, is } = await page.getByRole('main').evaluate((main) => {
        const ruler = document.createElement('div')
        ruler.style.cssText = 'position: absolute; block-size: var(--fgd-page-header)'
        main.append(ruler)
        const said = ruler.getBoundingClientRect().height
        ruler.remove()
        return { said, is: main.parentElement!.getBoundingClientRect().top }
      })
      expect(said, `${header} at ${width} px`).toBeCloseTo(is, 1)
    }
  }
})

test('a tab cut short of a ⋮ has an edge, for as long as there is more to scroll to', async ({ page }) => {
  const edge = (list: ReturnType<Page['getByRole']>) =>
    list.evaluate((list) => {
      const { visibility, borderInlineEndWidth } = getComputedStyle(list, '::after')
      return visibility === 'visible' && borderInlineEndWidth === '1px'
    })
  await page.setViewportSize({ width: 390, height: 900 })
  await openCases(page)
  const months = page.getByRole('tablist', { name: 'Minutes' })
  expect(await edge(months), 'at the start').toBe(true)
  await months.evaluate((list) => list.scrollTo({ left: list.scrollWidth, behavior: 'instant' }))
  await expect.poll(() => edge(months), 'at the end').toBe(false)
  // A row that fits has no more.
  await open(page, 'workspace')
  expect(await edge(page.getByRole('tablist')), 'a row that fits').toBe(false)
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`every tab keeps the whole of itself beside a ⋮, ${dir}`, async ({ page }) => {
    for (const width of [390, 800, 1100]) {
      await page.setViewportSize({ width, height: 900 })
      await openCases(page)
      if (dir === 'rtl') await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'))
      const list = page.getByRole('tablist', { name: 'Minutes' })
      await list.scrollIntoViewIfNeeded()
      for (const month of ['January', 'June', 'December']) {
        await list.getByRole('tab', { name: month }).evaluate((tab) => tab.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'instant' }))
        const presses = await list.evaluate((list) => {
          const more = document.querySelector('[aria-label="More actions"]')!
          const { left, right } = list.getBoundingClientRect()
          const { top, bottom } = more.getBoundingClientRect()
          const at = (x: number) => document.elementFromPoint(x, (top + bottom) / 2 + 10)
          const body = document.body.getBoundingClientRect()
          // On whole pixels: between two, the browser tries the next one.
          const across = (from: number, to: number) => Array.from({ length: Math.max(0, Math.floor(to) - Math.ceil(from)) }, (_, index) => Math.ceil(from) + index)
          return {
            // Anywhere on the row of tabs that is the ⋮'s, and how much is the ⋮'s in all.
            taken: across(left, right).filter((x) => more.contains(at(x))).length,
            more: across(body.left, body.right).filter((x) => more.contains(at(x))).length,
          }
        })
        expect(presses.taken, `${month} at ${width} px`).toBe(0)
        expect(presses.more, `the ⋮ at ${width} px`).toBeGreaterThanOrEqual(43)
        expect(presses.more, `the ⋮ at ${width} px`).toBeLessThanOrEqual(45)
      }
    }
  })
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the menu is a link that shows the sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(demo('workspace'))
    const bar = page.getByRole('banner')
    const pages = page.getByRole('navigation', { name: 'Garden' })
    await expect(bar.getByRole('button', { name: 'Menu' })).toHaveCount(0)
    await expect(pages).toBeHidden()
    await bar.getByRole('link', { name: 'Menu' }).click()
    await expect(pages.getByRole('link', { name: 'Tool shed' })).toBeInViewport()
    // Over the page, under the bar, which is still in the window.
    await expect(bar).toBeInViewport({ ratio: 0.9 })
    expect((await pages.boundingBox())!.y).toBeLessThan((await page.getByRole('heading', { level: 1 }).boundingBox())!.y)
    await bar.getByRole('link', { name: 'Close' }).click()
    await expect(pages).toBeHidden()
    await expect(bar.getByRole('link', { name: 'Menu' })).toBeVisible()
  })

  test('closing the menu moves nothing, and Back opens it again', async ({ page }) => {
    // So that a page that did move would be there at once, and not on its way.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const [name, sidebar] of [['document', 'Rules'], ['pending', 'Garden']] as const) {
      await page.setViewportSize({ width: 390, height: 600 })
      await page.goto(demo(name))
      const bar = page.getByRole('banner')
      const pages = page.getByRole('navigation', { name: sidebar })
      await bar.getByRole('link', { name: 'Menu' }).click()
      await expect(pages).toBeVisible()
      // A little down the page, with Close still in reach. Pressed as it is: Playwright's own click would scroll to it first.
      await page.evaluate(() => window.scrollTo({ top: 20, behavior: 'instant' }))
      const y = await page.evaluate(() => window.scrollY)
      await bar.getByRole('link', { name: 'Close' }).evaluate((link: HTMLElement) => link.click())
      await expect(pages).toBeHidden()
      expect(await page.evaluate(() => window.scrollY), name).toBe(y)
      await page.goBack()
      await expect(pages).toBeInViewport()
      await expect(bar.getByRole('link', { name: 'Close' })).toBeInViewport()
    }
  })

  test('the open menu is as tall as its list, and the page right under it', async ({ page }) => {
    for (const [name, sidebar] of [['pending', 'Garden'], ['workspace', 'Garden']] as const) {
      for (const [width, height] of [[390, 1400], [768, 1400]]) {
        await page.setViewportSize({ width, height })
        await page.goto(demo(name))
        await page.getByRole('banner').getByRole('link', { name: 'Menu' }).click()
        const list = (await page.getByRole('navigation', { name: sidebar }).boundingBox())!
        const main = (await page.getByRole('main').boundingBox())!
        expect(main.y - (list.y + list.height), `${name} at ${width} px`).toBeLessThanOrEqual(1)
      }
    }
  })

  test('the contents are a list over the page where there is no column for them', async ({ page }) => {
    for (const width of [390, 1100]) {
      await page.setViewportSize({ width, height: 844 })
      await page.goto(demo('document'))
      const contents = page.getByRole('navigation', { name: 'Contents' })
      await expect(contents).toHaveCount(1)
      const [list, title, main] = await Promise.all([contents.boundingBox(), page.getByRole('heading', { level: 1 }).boundingBox(), page.getByRole('main').boundingBox()])
      expect(list!.y + list!.height, `${width} px`).toBeLessThan(title!.y)
      expect(list!.x, `${width} px`).toBeCloseTo(main!.x, 0)
      await expect(page.getByRole('button', { name: /Contents/ })).toHaveCount(0)
      await contents.getByRole('link', { name: 'Work days' }).click()
      await expect(page.getByRole('heading', { name: 'Work days' })).toBeInViewport()
      const sidebar = page.getByRole('navigation', { name: 'Rules' })
      if (width >= 1024) expect((await sidebar.boundingBox())!.x).toBe(40)
      else await expect(sidebar).toBeHidden()
    }
  })

  test('from 1024 px the sidebar is there, and no menu', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 844 })
    await page.goto(demo('workspace'))
    await expect(page.getByRole('navigation', { name: 'Garden' })).toBeVisible()
    await expect(page.getByRole('banner').getByRole('link', { name: 'Menu' })).toBeHidden()
  })
})

test('the strip of contents gives the top of the window to a Text Toolbar in use, and keeps its room', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 })
  await open(page, 'document')
  const contents = page.getByRole('main').getByRole('navigation', { name: 'Contents' }).or(page.getByRole('main').getByRole('button', { name: /Contents/ })).first()
  await expect(contents).toBeVisible()
  const top = () => page.getByRole('heading', { level: 1 }).evaluate((heading) => heading.getBoundingClientRect().top)
  const before = await top()
  // What the toolbar says of itself while words are selected.
  await page.evaluate(() => document.querySelector('main article')!.setAttribute('data-fgd-text-toolbar', 'active'))
  await expect(contents).toBeHidden()
  expect(await top()).toBe(before)
  await page.evaluate(() => document.querySelector('main article')!.setAttribute('data-fgd-text-toolbar', 'rest'))
  await expect(contents).toBeVisible()
})
