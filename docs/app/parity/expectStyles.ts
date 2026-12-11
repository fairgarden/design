import { test, expect, type Page } from '@playwright/test'
import { component, openParity, viewports } from './pages'

/*
 * Parity of a component's parts that no text, role or test id reaches (a
 * badge's edge, an alert's bar, a glyph's fill, a meter's track): each check
 * names a CSS selector inside a case's block on each side and the computed
 * properties to compare. Call it from a component's `test.ts` beside
 * describeParity:
 *
 *   describeStyles(import.meta.filename, styles)
 */
export interface StyleCheck {
  web: string
  email: string
  properties: string[]
}

export type StyleChecks = Record<string, StyleCheck[]>

async function read(page: Page, id: string, selector: string, properties: string[]) {
  const element = page.locator(`[data-case="${id}"] ${selector}`).first()
  await expect(element, `${id}: ${selector}`).toBeAttached()
  return element.evaluate(
    (node, names) => Object.fromEntries(names.map((name) => [name, getComputedStyle(node).getPropertyValue(name)])),
    properties
  )
}

/** Defines the style tests of the component whose `test.ts` is `file`. */
export function describeStyles(file: string, checks: StyleChecks) {
  for (const viewport of viewports) {
    test(`${component(file)} parts paint as their web twins at ${viewport.width}px in ${viewport.colorScheme} mode`, async ({ browser, baseURL }) => {
      test.setTimeout(5 * 60 * 1000)
      const { web, email, close } = await openParity(browser, baseURL, file, viewport)
      for (const [id, list] of Object.entries(checks)) {
        for (const check of list) {
          expect
            .soft(await read(email, id, check.email, check.properties), `${id}: ${check.email}`)
            .toEqual(await read(web, id, check.web, check.properties))
        }
      }
      await close()
    })
  }
}
