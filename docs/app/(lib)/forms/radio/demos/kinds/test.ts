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
  // The demo's code loads after the page, and replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo
}

test('kinds chooses an option pill, never the disabled one', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  await expect(demo.getByRole('radiogroup')).toHaveCount(2)
  const pills = demo.getByRole('radiogroup', { name: 'How often should we write?' })
  await expect(pills.getByRole('radio')).toHaveCount(4)
  const week = pills.getByRole('radio', { name: 'Every Week' })
  const month = pills.getByRole('radio', { name: 'Every Month' })
  const year = pills.getByRole('radio', { name: 'A Few Times a Year' })
  const daily = pills.getByRole('radio', { name: 'Every Day (unavailable)' })
  await expect(month).toHaveAttribute('aria-checked', 'true')
  await expect(week).toHaveAttribute('aria-checked', 'false')
  await expect(daily).toBeDisabled()

  await pills.getByText('Every Week', { exact: true }).click()
  await expect(week).toHaveAttribute('aria-checked', 'true')
  await expect(month).toHaveAttribute('aria-checked', 'false')

  await week.focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(year).toBeFocused()
  await expect(year).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('ArrowDown')
  await expect(daily).toHaveAttribute('aria-checked', 'false')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('kinds swatches echo the chosen color name in the legend', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const demo = await openDemo(page)

  const legend = demo.getByText(/^Color: /)
  const swatches = demo.getByRole('radiogroup', { name: /^Color: / })
  await expect(legend).toHaveText('Color: Moss')
  await expect(swatches).toHaveAccessibleName('Color: Moss')
  await expect(swatches.getByRole('radio')).toHaveCount(5)
  for (const name of ['Moss', 'Rust', 'Slate', 'Oat', 'Ink']) {
    await expect(swatches.getByRole('radio', { name, exact: true })).toBeEnabled()
  }
  await expect(swatches.getByRole('radio', { name: 'Moss', exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  )

  const rust = swatches.getByRole('radio', { name: 'Rust', exact: true })
  await rust.click()
  await expect(rust).toHaveAttribute('aria-checked', 'true')
  await expect(swatches.getByRole('radio', { name: 'Moss', exact: true })).toHaveAttribute(
    'aria-checked',
    'false',
  )
  await expect(legend).toHaveText('Color: Rust')

  await rust.focus()
  await page.keyboard.press('ArrowRight')
  const slate = swatches.getByRole('radio', { name: 'Slate', exact: true })
  await expect(slate).toBeFocused()
  await expect(slate).toHaveAttribute('aria-checked', 'true')
  await expect(legend).toHaveText('Color: Slate')
  await expect(swatches).toHaveAccessibleName('Color: Slate')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('only the chosen swatch looks chosen', async ({ page }) => {
    await page.goto(route)
    const demo = page.locator('[class*="_preview"]').first()
    const swatches = demo.locator('label[class*="kindSwatch"]')
    // The demo gives its radios no name, which makes them no group to a browser: give them one.
    await swatches.locator('input').evaluateAll((inputs) => inputs.forEach((input) => input.setAttribute('name', 'color')))
    await swatches.nth(1).click()
    await expect(swatches.nth(1).locator('input')).toBeChecked()
    // A build and a development server name a class differently: both end it in an underscore and its name.
    const part = (name: string) => `:is([class$="_${name}"], [class*="_${name} "])`
    const rings = await swatches
      .locator(`${part('circle')} > ${part('swatch')}`)
      .evaluateAll((discs) => discs.map((disc) => getComputedStyle(disc).outlineStyle !== 'none'))
    expect(rings).toEqual([false, true, false, false, false])
    const dots = await swatches.locator(part('indicator')).evaluateAll((all) => all.map((dot) => dot.checkVisibility()))
    expect(dots).toEqual([false, true, false, false, false])
  })
})

test('kinds makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, { width: 560 })
})
