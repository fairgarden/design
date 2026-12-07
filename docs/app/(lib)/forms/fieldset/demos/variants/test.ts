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
  const demoRoot = page.locator('.demo').first()
  // The preview remounts, losing its state, when the demo's code content replaces the loading
  // fallback. The tabs are disabled until then, so wait for them before interacting.
  await expect(
    demoRoot.locator('[role="tab"][aria-disabled="true"], [role="tab"][disabled]'),
  ).toHaveCount(0, { timeout: 30000 })
  // A single-file demo has no tabs: its source buttons stay disabled until the content lands.
  await expect(demoRoot.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  // Scope to the preview surface; the code panel also carries grounds, buttons and text.
  const demo = demoRoot.locator('[class*="__preview"]').first()
  return demo
}

test('variants shows open, framed and ledger groups and a disabled group', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  // A native fieldset is a group named by its legend.
  await expect(demo.locator('fieldset')).toHaveCount(4)

  const contact = demo.getByRole('group', { name: 'Contact' })
  const water = demo.getByRole('group', { name: 'Water Calculator' })
  const order = demo.getByRole('group', { name: 'Print Order' })
  const shipping = demo.getByRole('group', { name: 'Shipping Address' })

  await expect(contact).toHaveClass(/__text/)
  await expect(water).toHaveClass(/__outline/)
  await expect(order).toHaveClass(/__ledger/)
  await expect(shipping).toHaveClass(/__text/)

  // Open: two fields, the phone marked optional.
  await expect(contact.getByRole('textbox', { name: 'Email Address' })).toHaveAttribute('type', 'email')
  await expect(contact.getByRole('textbox', { name: /Phone Number/ })).toHaveAttribute('type', 'tel')
  await expect(contact.getByText('(optional)', { exact: true })).toBeVisible()

  // Framed: a number field starting at 4 hours.
  const hours = water.getByRole('textbox', { name: 'Hiking Hours' })
  await expect(hours).toHaveValue('4')
  await expect(water.getByText('h', { exact: true })).toBeVisible()

  // Ledger: the dotted frame and one leader per row, all decorative.
  // The fieldset's own decoration only; each Input also draws its own aria-hidden edge svg.
  const decoration = 'svg[aria-hidden="true"][class*="__frame"], svg[aria-hidden="true"][class*="__leader"]'
  await expect(order.locator(decoration)).toHaveCount(3)
  await expect(order.getByRole('textbox', { name: 'Heron Print' })).toHaveValue('1')
  await expect(order.getByRole('textbox', { name: 'Egret Print' })).toHaveValue('0')
  await expect(contact.locator(decoration)).toHaveCount(0)

  // Disabled: the group and its control are disabled.
  // Playwright's toBeDisabled ignores a fieldset's own native `disabled`; read the attribute.
  await expect(shipping).toHaveAttribute('disabled', '')
  await expect(shipping).toHaveAttribute('data-disabled', '')
  const street = shipping.getByRole('textbox', { name: 'Street' })
  await expect(street).toHaveValue('12 Marsh Lane')
  await expect(street).toBeDisabled()
  await expect(contact).toBeEnabled()

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('variants moves through the enabled fields by keyboard and skips the disabled group', async ({ page }) => {
  const pageErrors: Error[] = []
  page.on('pageerror', (error) => pageErrors.push(error))

  const demo = await openDemo(page)
  const order = demo.getByRole('group', { name: 'Print Order' })
  const heron = order.getByRole('textbox', { name: 'Heron Print' })
  const egret = order.getByRole('textbox', { name: 'Egret Print' })

  await heron.click()
  await expect(heron).toBeFocused()
  await heron.fill('3')
  await expect(heron).toHaveValue('3')
  await page.keyboard.press('Tab')
  await expect(egret).toBeFocused()
  await page.keyboard.press('Tab')
  // The disabled street field is not in the tab order.
  await expect(demo.getByRole('textbox', { name: 'Street' })).not.toBeFocused()

  // Pointer on the disabled field does not focus it.
  const street = demo.getByRole('textbox', { name: 'Street' })
  // Forced, since Playwright refuses to click a disabled control.
  await street.click({ force: true })
  await expect(street).not.toBeFocused()
  await expect(street).toHaveValue('12 Marsh Lane')

  expect(pageErrors, 'the demo should run without uncaught errors').toEqual([])
})

test('variants makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    width: 800,
    // The one-column stack is too tall for a wide image: lay it out in 2 columns.
    prepare: async ({ preview }) => {
      await preview.locator('[class*="stack"]').first().evaluate((stack: HTMLElement) => {
        stack.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))'
        stack.style.alignItems = 'start'
        stack.style.maxInlineSize = 'none'
      })
    },
  })
})
