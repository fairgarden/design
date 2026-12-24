import path from 'node:path'
import { test, expect } from '@playwright/test'
import { expectOpenGraph } from '../../../../og'
import { selectByTouch, selectWords } from '../../../../../selecting'

const route = path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('each tool has the words, one after the other, a control of the app’s own too', async ({ page }) => {
  await page.goto(`/preview${route}`)
  await page.waitForLoadState('networkidle')
  const keep = page.getByRole('button', { name: 'Keep' })
  await expect(keep).toBeDisabled()

  await selectWords(page, 'keep hoses off')
  await expect(keep).toBeEnabled()
  await keep.click()
  await expect(keep).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Kept: “keep hoses off”')).toBeVisible()
  await page.getByRole('button', { name: 'Copy' }).click()
  await expect(page.getByText('Copied “keep hoses off”')).toBeVisible()
  await page.getByRole('button', { name: 'Comment' }).click()
  await expect(page.getByText('A comment on “keep hoses off”')).toBeVisible()

  // The state is of the words selected, not of the button.
  await selectWords(page, 'locks the gate')
  await expect(keep).toHaveAttribute('aria-pressed', 'false')

  // One stop for Tab, and the arrow keys from there.
  await page.keyboard.press('Alt+F10')
  await expect(page.getByRole('button', { name: 'Comment' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(keep).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Kept: “keep hoses off”, “locks the gate”')).toBeVisible()
})

test('in large text on a phone the tools wrap in the bar, and all of them are in the window', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const client = await page.context().newCDPSession(page)
  await client.send('Page.setFontSizes', { fontSizes: { standard: 48, fixed: 39 } })
  await page.goto(`/preview${route}`)
  await page.waitForLoadState('networkidle')
  await selectByTouch(page, 'keep hoses off')
  for (const name of ['Comment', 'Keep', 'Copy']) {
    await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
  }
  const status = page.getByRole('toolbar').locator('xpath=..').getByText('Use the tools on what you selected.')
  await expect(status).toBeInViewport({ ratio: 1 })
})

test('several makes an OpenGraph image', { tag: '@og' }, async ({ page }) => {
  await expectOpenGraph(page, {
    prepare: async ({ preview }) => {
      await preview.locator('[data-fgd-paragraph="1"]').evaluate((paragraph) => {
        const [words, at] = [paragraph.firstChild!, paragraph.textContent!.indexOf('May 1')]
        document.getSelection()!.setBaseAndExtent(words, at, words, at + 5)
      })
      await expect(preview.getByRole('button', { name: 'Comment' })).toBeEnabled()
    },
  })
})
