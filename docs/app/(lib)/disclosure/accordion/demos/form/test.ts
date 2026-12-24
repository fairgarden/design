import path from 'node:path'
import { test, expect, type Locator, type Page } from '@playwright/test'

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
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

const row = (demo: Locator, name: string) => demo.getByRole('heading', { level: 3 }).getByRole('button', { name })

test("a row's line is read in its button, and the title alone names its panel", async ({ page }) => {
  const demo = await openDemo(page)
  await expect(row(demo, 'Contact')).toHaveAccessibleName('Contact No email address yet')
  await expect(demo.getByRole('region', { name: 'Garden name', exact: true, includeHidden: true })).toBeAttached()
})

test('a closed row opens when a field inside it fails, and the first one takes focus', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)
  const save = demo.getByRole('button', { name: 'Save Garden' })

  await save.click()
  await expect(row(demo, 'Contact')).toHaveAttribute('aria-expanded', 'true')
  await expect(demo.getByRole('textbox', { name: 'Email Address' })).toBeFocused()
  await expect(demo.getByText('Enter an email address.')).toBeVisible()
  // A row whose fields are all right stays closed.
  await expect(row(demo, 'Garden name')).toHaveAttribute('aria-expanded', 'false')

  // A failure only a `validate` function finds opens its row too.
  await demo.getByRole('textbox', { name: 'Email Address' }).fill('garden@example.org')
  await expect(row(demo, 'Dues')).toHaveAttribute('aria-expanded', 'true')
  await row(demo, 'Dues').click()
  await expect(demo.getByRole('textbox', { name: 'Dues a Year' })).toBeHidden()
  await save.click()
  await expect(demo.getByRole('textbox', { name: 'Dues a Year' })).toBeFocused()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test("a closed row opens for the browser's own check of a plain form", async ({ page }) => {
  const demo = await openDemo(page)
  await demo.locator('form').evaluate((form: HTMLFormElement) => {
    form.noValidate = false
  })
  await demo.getByRole('button', { name: 'Save Garden' }).click()
  await expect(row(demo, 'Contact')).toHaveAttribute('aria-expanded', 'true')
  await expect(demo.getByRole('textbox', { name: 'Email Address' })).toBeFocused()
})

test('a field that Form does not check opens no row', async ({ page }) => {
  const demo = await openDemo(page)
  await demo.getByRole('textbox', { name: 'Email Address', includeHidden: true }).evaluate((input) => {
    // A plain input beside the Field, required and empty, in a closed row whose own fields are all right.
    const plain = document.createElement('input')
    plain.required = true
    document.querySelector('h3 + [role="region"] > div')?.append(plain)
    return input.isConnected
  })
  await demo.getByRole('button', { name: 'Save Garden' }).click()
  await expect(row(demo, 'Contact')).toHaveAttribute('aria-expanded', 'true')
  await expect(row(demo, 'Garden name')).toHaveAttribute('aria-expanded', 'false')
})

test('a float inside a panel stays inside it once it is open', async ({ page }) => {
  const demo = await openDemo(page)
  const panel = demo.getByRole('region', { name: 'Garden name', exact: true, includeHidden: true })
  await panel.locator('> div').evaluate((content) => {
    const float = document.createElement('div')
    float.style.cssText = 'float: inline-start; block-size: 240px; inline-size: 40px'
    content.append(float)
  })
  await row(demo, 'Garden name').click()
  // At rest, when the panel no longer clips.
  await expect(panel).toHaveCSS('overflow-y', 'visible')
  const [content, next] = await Promise.all([panel.boundingBox(), row(demo, 'Contact').boundingBox()])
  expect(content!.height).toBeGreaterThan(240)
  expect(next!.y).toBeGreaterThanOrEqual(content!.y + content!.height - 1)
})

for (const { when, wait } of [
  { when: 'a frame later', wait: 0 },
  { when: 'late, on a busy page', wait: 400 },
]) {
  test(`focus goes back when a row is refused ${when}`, async ({ page }) => {
    const demo = await openDemo(page)
    // What Base UI does where the app does not take up the opening: it hides the panel again a frame later.
    await page.evaluate((wait) => {
      document.addEventListener(
        'beforematch',
        (event) => {
          event.stopImmediatePropagation()
          const panel = event.target as HTMLElement
          // Base UI looks for this to put it back.
          panel.dataset.asked = String(panel.hasAttribute('data-starting-style'))
          setTimeout(() => requestAnimationFrame(() => panel.setAttribute('hidden', 'until-found')), wait)
        },
        true,
      )
    }, wait)
    await demo.getByRole('button', { name: 'Save Garden' }).click()
    await expect(demo.getByRole('region', { name: 'Contact', exact: true, includeHidden: true })).toHaveAttribute('data-asked', 'true')
    await expect(row(demo, 'Contact')).toHaveAttribute('aria-expanded', 'false')
    await expect(demo.getByRole('button', { name: 'Save Garden' })).toBeFocused()
  })
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('every row shows its panel, and nothing promises a toggle', async ({ page }) => {
    await page.goto(route)
    const demo = page.locator('[class*="_preview"]').first()
    for (const name of ['Garden Name', 'Email Address', 'Dues a Year']) {
      await expect(demo.getByRole('textbox', { name })).toBeVisible()
    }
    await expect(demo.locator('h3 svg')).toHaveCount(3)
    for (const glyph of await demo.locator('h3 svg').all()) await expect(glyph).toBeHidden()
  })
})
