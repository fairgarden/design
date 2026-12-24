import { test, expect, type Locator, type Page } from '@playwright/test'
import { component, openColorPrint, openParity, viewports } from './pages'
import type { Check, ParityCases, Target } from './parity'

/*
 * The parity test (see parity.tsx, and pages.ts for what it opens). Call it
 * from a component's `test.ts`:
 *
 *   describeParity(import.meta.filename, cases)
 *
 * It opens the component's parity page and email at the email's two widths
 * (600 px, and 360 px for the narrow layout) in both color schemes, and for
 * every case compares the computed styles and geometry of each target, at
 * rest and hovered. Text positions may differ by half a pixel: the web
 * centres a label with flex, the email with its line height, and the two
 * snap to the pixel grid differently.
 *
 * Then it prints both, from each color scheme (a dark-mode client prints
 * light too): every target the web prints is compared for its ink, edge and
 * type (not its fill: the email prints none in black and white, while the
 * web's computed background keeps one its print drops), and every target
 * the web hides in print is hidden in the email. Last, the email rendered
 * for color print (`print="color"`, `?print=color`) prints every target in
 * its light-mode ink and edge again.
 */

/** A RegExp matching `text` at the start: in print a link's or button's name is followed by its URL. */
function startsWith(text: string) {
  return new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
}

/** Every match of the target in a case's block. In print a name is matched by its start, as the printed URL joins it. */
function matches(page: Page, id: string, target: Target, print: boolean) {
  const block = page.locator(`[data-case="${id}"]`)
  if ('role' in target) {
    return block.getByRole(target.role, print ? { name: startsWith(target.name), includeHidden: true } : { name: target.name, exact: true })
  }
  if ('testId' in target) return block.getByTestId(target.testId)
  return block.getByText(target.text, { exact: true })
}

/**
 * The target in a case's block: its first match on screen. In print, the
 * first match shown, where a part prints in place of its screen twin (a
 * stacked table's rows, the footer's imprint); else the first, hidden, so
 * it can be checked as hidden. By index, so it stays the same element when
 * the media changes.
 */
async function locate(page: Page, id: string, target: Target, print = false): Promise<Locator> {
  const all = matches(page, id, target, print)
  if (print) {
    const count = await all.count()
    for (let index = 0; index < count; index++) if (await all.nth(index).isVisible()) return all.nth(index)
  }
  return all.first()
}

type Measure = Awaited<ReturnType<typeof read>>

/** The target's computed styles and geometry, once it is shown. */
async function measure(page: Page, id: string, target: Target, print = false) {
  const element = await locate(page, id, target, print)
  await expect(element).toBeVisible()
  return read(element)
}

/** An element's computed styles and geometry; the ink and underline are its first shown text's own (a label span's on the web). */
async function read(element: Locator) {
  return element.evaluate((node) => {
    const style = getComputedStyle(node)
    const rect = node.getBoundingClientRect()
    // The first text shown: a part hidden in this medium (a print-only URL, a stacked table's records in print) is
    // skipped, and so is a word for assistive technology only, clipped to nothing.
    const shown = (element: Element | null) =>
      element != null && element.checkVisibility() && getComputedStyle(element).clipPath !== 'inset(50%)'
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
      acceptNode: (text) =>
        text.textContent?.trim() && shown(text.parentElement) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
    })
    const first = walker.nextNode()
    const textStyle = getComputedStyle(first?.parentElement ?? node)
    let text = null
    if (first) {
      const range = document.createRange()
      range.selectNodeContents(first)
      const box = range.getBoundingClientRect()
      text = { x: box.x - rect.x, y: box.y - rect.y, width: box.width }
    }
    // A transparent fill shows what is behind it, as the email's unfilled link does.
    const fill = (element: Element | null): string => {
      for (let current = element; current; current = current.parentElement) {
        const background = getComputedStyle(current).backgroundColor
        if (background !== 'rgba(0, 0, 0, 0)' && background !== 'transparent') return background
      }
      return 'none'
    }
    const decorated = textStyle.textDecorationLine !== 'none' ? textStyle : style
    return {
      paint: {
        color: textStyle.color,
        backgroundColor: fill(node),
        borderColor: style.borderTopWidth === '0px' ? 'none' : style.borderTopColor,
        borderWidth: style.borderTopWidth,
      },
      type: {
        fontFamily: textStyle.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, ''),
        fontSize: textStyle.fontSize,
        fontWeight: textStyle.fontWeight,
        fontStyle: textStyle.fontStyle,
        letterSpacing: textStyle.letterSpacing,
        textTransform: textStyle.textTransform,
      },
      decoration:
        decorated.textDecorationLine === 'none'
          ? { line: 'none' }
          : {
              line: decorated.textDecorationLine,
              color: decorated.textDecorationColor,
              thickness: decorated.textDecorationThickness,
            },
      box: { width: Math.round(rect.width * 2) / 2, height: Math.round(rect.height * 2) / 2 },
      text,
    }
  })
}

function compare(email: Measure, web: Measure, checks: Check[], label: string) {
  if (checks.includes('paint')) expect.soft(email.paint, `${label}: paint`).toEqual(web.paint)
  if (checks.includes('type')) expect.soft(email.type, `${label}: type`).toEqual(web.type)
  if (checks.includes('decoration')) expect.soft(email.decoration, `${label}: decoration`).toEqual(web.decoration)
  if (checks.includes('box')) expect.soft(email.box, `${label}: box`).toEqual(web.box)
  if (checks.includes('text') && email.text && web.text) {
    for (const axis of ['x', 'y', 'width'] as const) {
      expect.soft(Math.abs(email.text[axis] - web.text[axis]), `${label}: text ${axis}`).toBeLessThanOrEqual(0.5)
    }
  }
}

/** The ink and edge a print compares: no fill (see above). */
function printed(paint: Measure['paint']) {
  const { backgroundColor: _fill, ...rest } = paint
  return rest
}

/** A target as a failure names it: its role and name, its text or its test id. */
function named(target: Target) {
  if ('role' in target) return `${target.role} "${target.name}"`
  if ('testId' in target) return `test id "${target.testId}"`
  return `"${target.text}"`
}

/** Defines the parity tests of the component whose `test.ts` is `file`, over its `cases`. */
export function describeParity(file: string, cases: ParityCases) {
  for (const viewport of viewports) {
    test(`${component(file)} looks as its web twin at ${viewport.width}px in ${viewport.colorScheme} mode`, async ({ browser, baseURL }) => {
      test.setTimeout(5 * 60 * 1000)
      const { web, email, close } = await openParity(browser, baseURL, file, viewport)
      for (const [id, parity] of Object.entries(cases)) {
        for (const target of parity.targets) {
          compare(await measure(email, id, target.email), await measure(web, id, target.web), target.checks, `${id} ${named(target.web)}`)
          if (target.checks.includes('hover')) {
            await (await locate(web, id, target.web)).hover()
            await (await locate(email, id, target.email)).hover()
            compare(await measure(email, id, target.email), await measure(web, id, target.web), ['paint', 'decoration'], `${id} hovered`)
            await web.mouse.move(0, 0)
            await email.mouse.move(0, 0)
          }
        }
      }
      await close()
    })
  }

  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${component(file)} prints as its web twin from ${colorScheme} mode`, async ({ browser, baseURL }) => {
      test.setTimeout(5 * 60 * 1000)
      const { web, email, close } = await openParity(browser, baseURL, file, { width: 600, colorScheme })
      await web.emulateMedia({ media: 'print' })
      await email.emulateMedia({ media: 'print' })
      // The email's printed targets, for color print below.
      const printedTargets: { id: string; email: Target; element: Locator }[] = []
      for (const [id, parity] of Object.entries(cases)) {
        for (const target of parity.targets) {
          const label = `${id} ${named(target.web)} in print`
          const [onWeb, onEmail] = [await locate(web, id, target.web, true), await locate(email, id, target.email, true)]
          await expect(onWeb, `${label}: on the web`).toBeAttached()
          const visible = await onWeb.isVisible()
          expect.soft(await onEmail.isVisible(), `${label}: shown as on the web`).toBe(visible || target.emailPrints === true)
          if (!visible) continue
          printedTargets.push({ id, email: target.email, element: onEmail })
          const [inEmail, onTheWeb] = [await measure(email, id, target.email, true), await measure(web, id, target.web, true)]
          expect.soft(printed(inEmail.paint), `${label}: paint`).toEqual(printed(onTheWeb.paint))
          expect.soft(inEmail.type, `${label}: type`).toEqual(onTheWeb.type)
        }
      }

      // Rendered for color print, the email prints each target in its light-mode screen ink and edge.
      const colorPrint = await openColorPrint(email, file)
      await colorPrint.emulateMedia({ media: 'print' })
      // Photos print in color: no element is grayed, as mono print grays them.
      const grayed = await colorPrint.evaluate(() =>
        [...document.querySelectorAll('body *')].filter((element) => getComputedStyle(element).filter.includes('grayscale')).length
      )
      expect.soft(grayed, 'in color print: no photo grayed').toBe(0)
      const inColor = []
      for (const { id, email: target } of printedTargets) inColor.push((await read(await locate(colorPrint, id, target, true))).paint)
      await email.emulateMedia({ media: 'screen', colorScheme: 'light' })
      for (const [index, { id, element }] of printedTargets.entries()) {
        const { color, borderColor } = (await read(element)).paint
        expect.soft({ color: inColor[index].color, borderColor: inColor[index].borderColor }, `${id} in color print: ink`).toEqual({ color, borderColor })
      }
      await close()
    })
  }
}
