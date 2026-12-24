import path from 'node:path'
import { test, expect } from '@playwright/test'

const route = path
  .dirname(import.meta.filename)
  .split('/docs/app')
  .pop()!
  .replace(/\/\([^)]+\)/g, '')

test('each word a search found is a mark, and a plain mark has the same yellow', async ({ page }) => {
  await page.goto(route)
  const preview = page.locator('.demo').first().locator('[class*="_preview"]').first()
  await expect(preview.locator('mark')).toHaveText(['compost', 'compost'])
  const fills = await preview.evaluate((root) => {
    const plain = root.querySelector('p')!.appendChild(document.createElement('mark'))
    plain.textContent = 'plain'
    const look = (element: Element) => [getComputedStyle(element).backgroundColor, getComputedStyle(element).color]
    return [look(root.querySelector('mark')!), look(plain), look(root.querySelector('p')!)]
  })
  expect(fills[1]).toEqual(fills[0])
  // The words keep the ink of the text they are in.
  expect(fills[0][1]).toBe(fills[2][1])
  expect(fills[0][0]).not.toBe(fills[2][0])
})
