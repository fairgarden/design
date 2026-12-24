import { expect, test, type Page } from '@playwright/test'

/*
 * What is folded away on screen prints (spec §7.7): every panel of Tabs, an
 * Accordion, a Collapsible and an FAQ, on a page that has hydrated and on one
 * whose scripts have not run, where a closed panel is plain `hidden`. Tabs'
 * panels each print under their label, and under the list of them while no
 * script has gathered the labels.
 */
const folds = [
  { what: 'Tabs', route: '/navigation/tabs/demos/variants', panel: '[class*="_preview"] [role="tabpanel"]' },
  { what: 'Accordion', route: '/disclosure/accordion/demos/variants', panel: '[class*="_preview"] [role="region"]' },
  { what: 'Collapsible', route: '/disclosure/collapsible/demos/variants', panel: '[class*="_preview"] [class*="_panel"]' },
  { what: 'FAQ', route: '/disclosure/faq/demos/variants', panel: '[class*="_preview"] [role="region"]' },
  { what: 'an index row', route: '/content/index-rows/demos/event', panel: '[class*="_preview"] [class*="_panel"]' },
]

/** Each panel's height on paper. */
const heights = (page: Page, panel: string) => page.locator(panel).evaluateAll((panels) => panels.map((element) => Math.round(element.getBoundingClientRect().height)))

for (const { what, route, panel } of folds) {
  for (const scripts of ['have run', 'have not run yet']) {
    test(`every panel of ${what} prints where scripts ${scripts}`, async ({ page }) => {
      if (scripts === 'have not run yet') await page.route(/\.js(\?|$)/, (request) => request.abort())
      await page.goto(route)
      if (scripts === 'have run') await expect(page.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
      // Some are closed on screen, or this would prove nothing.
      expect(await page.locator(panel).evaluateAll((panels) => panels.filter((element) => element.hasAttribute('hidden')).length)).toBeGreaterThan(0)
      await page.emulateMedia({ media: 'print' })
      const shown = await heights(page, panel)
      expect(shown.length).toBeGreaterThan(1)
      for (const height of shown) expect(height).toBeGreaterThan(10)
    })
  }
}

test('a tab’s panel prints under its label', async ({ page }) => {
  await page.goto('/navigation/tabs/demos/variants')
  await expect(page.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  await page.emulateMedia({ media: 'print' })
  const labels = page.locator('[class*="_preview"] [role="tabpanel"] > [class*="_printLabel"]')
  expect(await labels.count()).toBe(await page.locator('[class*="_preview"] [role="tabpanel"]').count())
  for (const label of await labels.all()) await expect(label).toBeVisible()
  await expect(labels.first()).toHaveText('Overview')
  // The label heads its panel, and the list of tabs stays off the paper.
  const [top, panel] = await labels.nth(1).evaluate((element) => [element.getBoundingClientRect().top, element.parentElement!.getBoundingClientRect().top])
  expect(top).toBe(panel)
  await expect(page.locator('[class*="_preview"] [role="tablist"]').first()).toBeHidden()
})

for (const scripts of ['have run', 'have not run yet']) {
  test(`the list of Tabs with no panels doesn’t print where scripts ${scripts}`, async ({ page }) => {
    if (scripts === 'have not run yet') await page.route(/\.js(\?|$)/, (request) => request.abort())
    await page.goto('/states', { waitUntil: 'networkidle' })
    const list = page.locator('[role="tablist"]', { hasText: 'Month' })
    await expect(list).toBeVisible()
    await page.emulateMedia({ media: 'print' })
    await expect(list).toBeHidden()
  })
}

for (const scripts of ['are off', 'have not run yet']) {
  test.describe(`where scripts ${scripts}`, () => {
    test.use({ javaScriptEnabled: scripts === 'have not run yet' })

    test('the list prints as the names of the panels under it', async ({ page }) => {
      await page.route(/\.js(\?|$)/, (request) => request.abort())
      await page.goto('/navigation/tabs/demos/variants')
      await page.emulateMedia({ media: 'print' })
      for (const panel of await page.locator('[class*="_preview"] [role="tabpanel"]').all()) await expect(panel).toBeVisible()
      await expect(page.locator('[class*="_preview"] [role="tablist"]').first()).toBeVisible()
      await expect(page.getByRole('tab', { name: 'Stewardship' }).first()).toBeVisible()
    })
  })
}

/** Where a sheet starts in a long-form print of the page: each element's own words, in order. */
const sheets = async (page: Page) => {
  await page.evaluate(() => document.documentElement.setAttribute('data-print', 'long-form'))
  await page.emulateMedia({ media: 'print' })
  return page.locator('main *').evaluateAll((all) =>
    all.filter((element) => getComputedStyle(element).breakBefore === 'page').map((element) => element.textContent!.trim().replace(/\s+/g, ' ').slice(0, 40)),
  )
}

test('each chapter but the first starts a sheet, wherever its heading stands', async ({ page }) => {
  await page.goto('/overview/print')
  await page.locator('main').evaluate((main) => {
    main.innerHTML = `
      <nav><h2>On this page</h2></nav>
      <section><h1>Bylaws</h1><p>As amended.</p></section>
      <section><h2>Members</h2><h3>Dues</h3></section>
      <aside><h2>See also</h2></aside>
      <section><h2>Directors</h2></section>
      <section><div data-print="head"><p>Article 3.</p><h2>Meetings</h2></div></section>
      <h2>Notice</h2>
      <h2>Quorum</h2>
      <section data-print="aside"><h2>Join us</h2></section>
      <footer><h2>Contact</h2></footer>`
  })
  // An eyebrow goes along with its heading, so the head that holds both starts the sheet.
  expect(await sheets(page)).toEqual(['Directors', 'Article 3.Meetings', 'Notice', 'Quorum'])
})

test('a Section Header starts its sheet whole, its eyebrow with it', async ({ page }) => {
  await page.goto('/page/section-header/demos/kinds')
  const heads = page.locator('main [data-print="head"]:has(h2)')
  const words = await heads.evaluateAll((all) => all.map((element) => element.textContent!.trim().replace(/\s+/g, ' ').slice(0, 40)))
  expect(words.length).toBeGreaterThan(1)
  expect(await sheets(page)).toEqual(expect.arrayContaining(words.slice(1)))
  await expect(page.locator('main [data-print="head"] h2').nth(1)).toHaveCSS('break-before', 'auto')
})

test('the Navigation Bar prints without a line, and everything in it keeps the system’s line weights', async ({ page }) => {
  await page.goto('/navigation/navigation-bar/demos/header')
  const bar = page.locator('[class*="_preview"] header').first()
  const line = () => bar.evaluate((element) => getComputedStyle(element).getPropertyValue('--border-size-1'))
  const onScreen = await line()
  await page.emulateMedia({ media: 'print' })
  await expect(bar).toHaveCSS('border-block-start-width', '0px')
  await expect(bar).toHaveCSS('border-block-end-width', '0px')
  expect(await line()).toBe(onScreen)
})

test('a field that is empty prints an empty frame, and one with a value prints it', async ({ page }) => {
  await page.goto('/forms/select/demos/states')
  const boxes = page.locator('[class*="_preview"] [role="combobox"]')
  await expect(boxes.first()).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  const printed = await boxes.evaluateAll((all) =>
    all.map((box) => {
      const placeholder = box.querySelector('[class*="_placeholder"]')
      return { empty: placeholder !== null, shown: placeholder === null || getComputedStyle(placeholder).visibility === 'visible' }
    }),
  )
  expect(printed.some(({ empty }) => empty)).toBe(true)
  expect(printed.some(({ empty }) => !empty)).toBe(true)
  for (const { empty, shown } of printed) expect(shown).toBe(!empty)
})

test('a Button that is a link prints its address, wrapped inside the sheet', async ({ page }) => {
  await page.goto('/page/cta-block/demos/kinds')
  await expect(page.locator('[class*="_preview"] a').first()).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  const button = page.locator('[class*="_preview"] a[data-print-url]').first()
  await button.evaluate((element) => element.setAttribute('data-print-url', `example.org/${'long-path/'.repeat(30)}`))
  expect(await button.evaluate((element) => getComputedStyle(element, '::after').content)).toContain('(example.org/long-path/')
  const [width, room] = await button.evaluate((element) => [element.scrollWidth, element.parentElement!.clientWidth])
  expect(width).toBeLessThanOrEqual(room)
})

/** Whether an element's own background is there at all. */
const filled = (element: Element) => !/^rgba\(.*, 0\)$|^transparent$/.test(getComputedStyle(element).backgroundColor)

test('a chosen radio prints its ●, whatever the browser does with backgrounds, and nothing dark under a mark', async ({ page }) => {
  await page.goto('/forms/radio/demos/grounds')
  const chosen = page.locator('[class*="_preview"] [role="radio"][data-checked]')
  await expect(chosen.first()).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  expect(await chosen.count()).toBeGreaterThan(1)
  for (const radio of await chosen.all()) {
    const mark = radio.locator('[class*="_indicator"]')
    await expect(mark).toHaveCSS('background-color', 'rgb(0, 0, 0)')
    await expect(mark).toHaveCSS('print-color-adjust', 'exact')
    await expect.poll(() => radio.evaluate(filled)).toBe(false)
    await expect.poll(() => radio.locator('xpath=ancestor::label[1]').evaluate(filled)).toBe(false)
  }

  await page.emulateMedia({ media: 'screen' })
  await page.goto('/forms/checkbox/demos/states')
  const box = page.locator('[class*="_preview"] [role="checkbox"][data-checked]').first()
  await expect.poll(() => box.evaluate(filled)).toBe(true)
  await page.emulateMedia({ media: 'print' })
  await expect.poll(() => box.evaluate(filled)).toBe(false)
})

test('the words in a textarea print before the scripts have run, and lines to write on where there are none', async ({ page }) => {
  await page.route(/\.js(\?|$)/, (request) => request.abort())
  await page.goto('/forms/input/demos/states')
  const notes = page.locator('[class*="_preview"] textarea').first()
  const lines = notes.locator('xpath=following-sibling::*[contains(@class, "_ruled")]')
  await page.emulateMedia({ media: 'print' })
  await expect(notes).toBeHidden()
  await expect(lines).toBeVisible()
  // As the server writes one that has a value.
  await notes.evaluate((element) => {
    element.textContent = 'A heron at the weir.'
  })
  await expect(notes).toBeVisible()
  await expect(lines).toBeHidden()
})
