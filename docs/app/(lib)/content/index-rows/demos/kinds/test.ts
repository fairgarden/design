import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

async function openDemo(page: Page) {
  await page.goto(route)
  // The standalone route renders a single demo.
  const demo = page.locator('.demo').first()
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // Scope queries to the rendered preview, not the code panel beside it. `first()`: the outermost
  // match is the preview itself; descendants may carry `__preview` in their class names too.
  return demo.locator('[class*="_preview"]').first()
}

const topics = [
  { label: 'Birding', count: '(29)' },
  { label: 'Trail work', count: '(21)' },
  { label: 'Native plants', count: '(17)' },
]

/** A listing (`section`), found by its header heading. */
function listing(preview: Locator, page: Page, name: string) {
  return preview.locator('section').filter({ has: page.getByRole('heading', { level: 2, name }) })
}

/** A row, found by its title heading. */
function rowOf(scope: Locator, page: Page, title: string) {
  return scope.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3, name: title }) })
}

test('kinds ranked list is ordered with ranks, counts and a current row', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await openDemo(page)

  const ranked = listing(preview, page, 'Most read topics')
  await expect(ranked).toHaveCount(1)

  // Ranked rows render an ordered list, whose order means something.
  const list = ranked.getByRole('list')
  await expect(list).toHaveJSProperty('tagName', 'OL')
  const rows = list.getByRole('listitem')
  await expect(rows).toHaveCount(topics.length)
  // Order is the point of a ranked list: each row starts with its rank numeral, with no period,
  // in the key column before the title.
  await expect(rows).toHaveText(
    topics.map((topic, index) => new RegExp(`^${index + 1}\\s*${topic.label}\\s*\\(\\d+\\)$`)),
  )

  for (const topic of topics) {
    const row = rowOf(list, page, topic.label)
    await expect(row).toHaveCount(1)
    // The count sits in the title heading, after the link; the rank does not.
    const heading = row.getByRole('heading', { level: 3 })
    await expect(heading).toHaveText(new RegExp(`^${topic.label}\\s*\\${topic.count.slice(0, -1)}\\)$`))
    // One title link per row.
    await expect(row.getByRole('link')).toHaveCount(1)
    await expect(heading.getByRole('link', { name: topic.label, exact: true })).toHaveAttribute('href', '#kinds')
  }

  // Only the Trail work row is marked current.
  await expect(ranked.locator('[aria-current]')).toHaveCount(1)
  await expect(rowOf(list, page, 'Trail work').getByRole('link')).toHaveAttribute('aria-current', 'page')

  // The footer's standalone link sits outside the list.
  const seeAll = ranked.getByRole('link', { name: 'See all topics' })
  await expect(seeAll).toBeVisible()
  await expect(seeAll).toHaveAttribute('href', '#kinds')
  await expect(list.getByRole('link', { name: 'See all topics' })).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds related and article lists show thumbnails, meta and deks', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await openDemo(page)

  // Three listings in all, two of them with a header heading.
  await expect(preview.locator('section')).toHaveCount(3)
  await expect(preview.getByRole('heading', { level: 2 })).toHaveText(['Most read topics', 'Related'])

  // Related: an unordered list, a decorative thumbnail beside each title.
  const related = listing(preview, page, 'Related')
  const relatedList = related.getByRole('list')
  await expect(relatedList).toHaveJSProperty('tagName', 'UL')
  const relatedTitles = ['How owls hear', 'Nest boxes that work']
  await expect(relatedList.getByRole('listitem')).toHaveCount(relatedTitles.length)
  for (const title of relatedTitles) {
    const row = rowOf(relatedList, page, title)
    await expect(row).toHaveCount(1)
    await expect(row.getByRole('link')).toHaveCount(1)
    await expect(row.getByRole('link', { name: title })).toHaveAttribute('href', '#kinds')
    const img = row.locator('img')
    await expect(img).toHaveCount(1)
    // Empty alt: the thumbnail is decorative, so it has no image role and adds nothing to the name.
    await expect(img).toHaveAttribute('alt', '')
    await expect(row.getByRole('img')).toHaveCount(0)
    // The thumbnail sits beside the title, not inside its heading or link.
    await expect(row.getByRole('heading', { level: 3 }).locator('img')).toHaveCount(0)
  }

  // Article: the one listing without a header heading.
  const article = preview
    .locator('section')
    .filter({ hasNot: page.getByRole('heading', { level: 2 }) })
  await expect(article).toHaveCount(1)
  const articleList = article.getByRole('list')
  await expect(articleList).toHaveJSProperty('tagName', 'UL')
  await expect(articleList.getByRole('listitem')).toHaveCount(2)

  const otter = rowOf(articleList, page, 'The long return of the river otter')
  await expect(otter).toHaveCount(1)
  await expect(otter.getByText('Field notes · 12 Sep 2026', { exact: true })).toBeVisible()
  await expect(
    otter.getByText('Twenty years after the last sighting, tracks on the sandbar.', { exact: true }),
  ).toBeVisible()

  const trees = rowOf(articleList, page, 'Why we leave the dead trees standing')
  await expect(trees).toHaveCount(1)
  await expect(trees.getByText('Stewardship · 3 Sep 2026', { exact: true })).toBeVisible()
  // The dek is optional: the second row has only its title and meta.
  await expect(trees.locator('p')).toHaveCount(1)

  // No row outside the ranked list is marked current.
  await expect(related.locator('[aria-current]')).toHaveCount(0)
  await expect(article.locator('[aria-current]')).toHaveCount(0)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds title links move focus by keyboard in reading order', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const preview = await openDemo(page)

  const order = [
    'Birding',
    'Trail work',
    'Native plants',
    'See all topics',
    'How owls hear',
    'Nest boxes that work',
    'The long return of the river otter',
    'Why we leave the dead trees standing',
  ]
  // The preview holds exactly these links, in this order.
  await expect(preview.getByRole('link')).toHaveCount(order.length)
  // Not exact: `index` links append a joiner before their visited ✓, which lands in the name.
  const link = (name: string) => preview.getByRole('link', { name })
  await link(order[0]).focus()
  await expect(link(order[0])).toBeFocused()
  for (const name of order.slice(1)) {
    await page.keyboard.press('Tab')
    await expect(link(name)).toBeFocused()
  }

  // Following a title link stays on the demo route, at its #kinds anchor.
  await link('How owls hear').click()
  await expect(page).toHaveURL(/#kinds$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds rows lead where their title does, but for what else is in them', async ({ page }) => {
  const preview = await openDemo(page)
  // What a press in the middle of an element lands on: the link it follows, or itself.
  const lands = (target: Locator) =>
    target.evaluate((element) => {
      element.scrollIntoView({ block: 'center' })
      const box = element.getBoundingClientRect()
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
      return hit?.closest('a, button')?.textContent?.trim() ?? null
    })

  // The key column is part of the row: a thumbnail and a rank lead to the page.
  const related = listing(preview, page, 'Related')
  expect(await lands(related.locator('img').first())).toBe('How owls hear')
  const birding = rowOf(listing(preview, page, 'Most read topics'), page, 'Birding')
  expect(await lands(birding.getByText('1', { exact: true }))).toBe('Birding')

  // A control an app puts in a row takes its own press, not the row's (§12.1).
  const dek = preview.getByText('Twenty years after the last sighting, tracks on the sandbar.')
  expect(await lands(dek)).toMatch(/^The long return of the river otter/)
  await dek.evaluate((element) => {
    element.insertAdjacentHTML('beforeend', ' <a href="#map">Map</a> <button type="button">Save</button>')
  })
  expect(await lands(dek.getByRole('link', { name: 'Map' }))).toBe('Map')
  expect(await lands(dek.getByRole('button', { name: 'Save' }))).toBe('Save')
})

test('kinds lead where their title does from the rank too, the current row included', async ({ page }) => {
  const preview = await openDemo(page)
  const rows = listing(preview, page, 'Most read topics').getByRole('listitem')
  for (const direction of ['ltr', 'rtl']) {
    await page.evaluate((dir) => document.documentElement.setAttribute('dir', dir), direction)
    for (const row of await rows.all()) {
      await row.scrollIntoViewIfNeeded()
      // The middle of the rank column, at the row's start.
      const hit = await row.evaluate((element) => {
        const box = element.getBoundingClientRect()
        const x = getComputedStyle(element).direction === 'rtl' ? box.right - 8 : box.left + 8
        return document.elementFromPoint(x, box.top + box.height / 2)?.closest('a')?.textContent ?? null
      })
      expect(hit, direction).toBe(await row.getByRole('link').first().textContent())
    }
    // The bar stands before the current row's text, clear of its rank.
    const current = rows.filter({ has: page.locator('a[aria-current]') })
    const [bar, text] = await current.evaluate((row) => {
      const area = row.getBoundingClientRect()
      const style = getComputedStyle(row, '::before')
      const rtl = getComputedStyle(row).direction === 'rtl'
      const link = row.querySelector('h3')!.getBoundingClientRect()
      const start = parseFloat(style.insetInlineStart)
      return [start + parseFloat(style.borderInlineStartWidth), Math.round(rtl ? area.right - link.right : link.left - area.left)]
    })
    expect(bar).toBeLessThan(0)
    expect(text).toBeGreaterThan(-bar)
  }
})

test('kinds makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
