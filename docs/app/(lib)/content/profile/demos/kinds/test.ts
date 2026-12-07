import path from 'node:path'
import { test, expect, type Page } from '@playwright/test'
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
  const demo = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="__preview"]').first()
}

test('kinds shows a byline, an author block and a bio row', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  // Byline: "By" and a linked name (a span, not a heading), then the date.
  const bylineLink = preview.getByRole('link', { name: 'Ana Díaz', exact: true })
  await expect(bylineLink).toHaveCount(1)
  await expect(bylineLink).toHaveAttribute('href', '#kinds')
  await expect(bylineLink.locator('xpath=..')).toHaveText(/^\s*By\s+Ana Díaz\s*$/)
  const date = preview.locator('time[datetime="2026-09-12"]')
  await expect(date).toHaveText('12 Sep 2026')

  // Only the author block and the bio row name with headings, both h3.
  const headings = preview.getByRole('heading', { level: 3 })
  await expect(headings).toHaveCount(2)
  await expect(headings).toHaveText(['Hemlock Ravine Commons', 'Ana Díaz'])

  // Author block: an initials portrait, the name and a description.
  const author = preview.getByRole('heading', { name: 'Hemlock Ravine Commons' }).locator('xpath=..')
  await expect(author).toContainText('HR')
  await expect(author).toContainText('40 acres of garden, orchard and meadow since 1987')
  await expect(author.getByRole('link')).toHaveCount(0)

  // Bio row: name, role, bio and two separate contact links in a list.
  const details = preview.getByRole('heading', { name: 'Ana Díaz', exact: true }).locator('xpath=..')
  await expect(details).toContainText('Stewardship director')
  await expect(details).toContainText('Ana leads the trail crews and the spring bird count.')
  const links = details.getByRole('list')
  await expect(links.getByRole('listitem')).toHaveCount(2)
  await expect(links.getByRole('link')).toHaveText(['ana@example.org', '@anadiaz'])

  // Portraits: decorative images (the name is adjacent) sized by the kind: byline 32 px,
  // bio 64 px (128 px from 768 px of container); the author block's initials at 40 px.
  const images = preview.locator('img')
  await expect(images).toHaveCount(2)
  for (const alt of await images.evaluateAll((els) => els.map((el) => el.getAttribute('alt')))) {
    expect(alt, 'portraits beside the name take empty alt').toBe('')
  }
  // Measured on the Avatar root (the image's parent), whose diameter includes the ring.
  const widths = await images.evaluateAll((els) =>
    els.map((el) => Math.round(el.parentElement!.getBoundingClientRect().width)).sort((a, b) => a - b),
  )
  expect(widths[0], 'the byline portrait is 32 px').toBe(32)
  expect([64, 128], 'the bio portrait is 64 px, or 128 px in a wide container').toContain(widths[1])
  const initials = preview.getByText('HR', { exact: true })
  await expect(initials).toBeVisible()
  expect(
    Math.round(await initials.evaluate((el) => el.parentElement!.getBoundingClientRect().width)),
    'the author portrait is 40 px',
  ).toBe(40)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds keeps the name link and each social link as their own tab stops', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  const nameLink = preview.getByRole('link', { name: 'Ana Díaz', exact: true })
  const email = preview.getByRole('link', { name: 'ana@example.org' })
  const handle = preview.getByRole('link', { name: '@anadiaz' })

  await nameLink.focus()
  await expect(nameLink).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(email).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(handle).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(email).toBeFocused()

  // Keyboard and pointer activation follow the link.
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#kinds$/)
  await page.evaluate(() => history.replaceState(null, '', location.pathname))
  await handle.click()
  await expect(page).toHaveURL(/#kinds$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds stretches the byline name link over the whole byline', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  // The name link's hit area covers the byline, so a press on the date follows the link. A raw
  // mouse press at the date's centre, because Playwright's click would refuse the covered target.
  const date = preview.locator('time[datetime="2026-09-12"]')
  const box = (await date.boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(page).toHaveURL(/#kinds$/)

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page)
})
