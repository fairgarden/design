import path from 'node:path'
import { test, expect } from '@playwright/test'

// The standalone demo route, derived from this file's location under `app`.
// Route groups such as `(lib)` are not part of the URL.
const route = path
  .dirname(import.meta.filename)
  .split('/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

async function openDemo(page: import('@playwright/test').Page) {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  // The preview remounts when the demo's code content replaces the loading fallback. The tabs
  // are disabled until then, so wait for them before asserting.
  await expect(
    demo.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="__preview"]').first()
}

test('prices marks every price as a data value, with the sale carried by words and a strike', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))
  const preview = await openDemo(page)

  // Every price is a `data` element with a machine-readable value, in reading order:
  // inline, struck original, current sale price, menu figure.
  const prices = preview.locator('data')
  await expect(prices).toHaveCount(4)
  expect(await prices.evaluateAll((els) => els.map((el) => el.getAttribute('value')))).toEqual([
    '12',
    '480',
    '180',
    '4.50',
  ])
  const price = (value: string) => preview.locator(`data[value="${value}"]`)

  // Inline: rendered as a span inside the paragraph (a div would break the `p`), with the
  // qualifier, figure and period in the price.
  const copy = preview.locator('p').filter({ hasText: 'Guided walks' })
  await expect(copy).toHaveText(/Guided walks\s+from \$12\s+per person, children free\./)
  const inlineRoot = price('12').locator('xpath=..')
  expect(await inlineRoot.evaluate((el) => [el.tagName, el.parentElement?.tagName])).toEqual(['SPAN', 'P'])
  await expect(price('12')).toHaveText(/^from \$12\s+per person$/)

  // Sale: the original inside `s`, struck through, with a hidden "Was"; the current price with
  // a hidden "Now"; the saving as a word.
  const struck = preview.locator('s')
  await expect(struck).toHaveCount(1)
  await expect(struck).toHaveText(/^Was\s*\$480$/)
  await expect(struck.locator('data')).toHaveAttribute('value', '480')
  await expect(struck).toHaveCSS('text-decoration-line', 'line-through')
  await expect(price('180')).toHaveText(/^Now\s*\$180$/)
  await expect(price('180').locator('xpath=ancestor::s')).toHaveCount(0)
  await expect(preview.getByText('Save $300', { exact: true })).toBeVisible()

  // The "Was" and "Now" words are for assistive technology only: clipped to a 1 px box.
  for (const [container, word] of [[struck, 'Was'], [price('180'), 'Now']] as const) {
    const label = container.getByText(word, { exact: true })
    await expect(label).toHaveCount(1)
    const box = await label.boundingBox()
    expect(box, `${word} should be laid out`).not.toBeNull()
    expect(box!.width, `${word} should be visually hidden`).toBeLessThanOrEqual(1)
    await expect(label).toHaveCSS('position', 'absolute')
  }

  // Menu: the figure with superscript cents.
  await expect(price('4.50')).toHaveText('$450')
  const cents = price('4.50').getByText('50', { exact: true })
  await expect(cents).toBeVisible()
  await expect(cents).toHaveCSS('vertical-align', 'super')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})
