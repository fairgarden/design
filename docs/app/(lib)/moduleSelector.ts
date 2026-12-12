import { expect, type Page } from '@playwright/test'

/**
 * A selector for every element that carries a class of one CSS module, such
 * as each Ground's own element, where the components inside it repeat its
 * `data-ground`.
 *
 * Next names a module's classes by a hash of where the file is, which differs
 * between this repository on its own and in a distribution. So the module is
 * named by a class only it defines, and its hash is read from the page's
 * stylesheets. Call it once the demo is open.
 */
export async function moduleSelector(page: Page, ownClass: string) {
  const prefixes = await page.evaluate((name) => {
    const found = new Set<string>()
    for (const sheet of document.styleSheets) {
      for (const rule of sheet.cssRules) {
        for (const [, prefix] of rule.cssText.matchAll(new RegExp(`\\.([\\w-]+_)${name}\\b`, 'g'))) {
          found.add(prefix)
        }
      }
    }
    return [...found]
  }, ownClass)
  expect(prefixes, `one CSS module on the page defines .${ownClass}`).toHaveLength(1)
  return `[class*="${prefixes[0]}"]`
}

/** Every Ground's own element. */
export const groundSelector = (page: Page) => moduleSelector(page, 'island')
