import { devices, expect, test, type Locator, type Page } from '@playwright/test'

/*
 * Hover and pressed, over the components' demos [D271]. On touch, a tap
 * leaves no hover behind it. Under a pointer, a press on a control that
 * holds a state already wears what the control wears once it is let go, so
 * nothing the eye follows changes twice; and one that holds none keeps a
 * look of its own while it is down. What the stylesheets promise of every
 * component is checked in the package's own test/interaction-states.test.js.
 */

/** Opens a demo and hands back its preview, once its scripts run. */
async function preview(page: Page, route: string): Promise<Locator> {
  await page.goto(route)
  const demo = page.locator('.demo').first()
  await expect(demo.getByRole('button', { name: /^(Copy .+ source|Copy code|More actions)$/ }).first()).toBeEnabled({ timeout: 30000 })
  return demo.locator('[class*="_preview"]').first()
}

/** Everything a hover or a press may paint, on the element, its pseudo-elements and what is in it. */
function paint(target: Locator) {
  return target.evaluate((element) => {
    const read = (node: Element, pseudo?: string) => {
      const style = getComputedStyle(node, pseudo)
      const names = ['color', 'background-color', 'border-top-color', 'border-top-width', 'border-inline-start-width', 'outline-style', 'outline-color', 'text-decoration', 'font-weight', 'stroke-width', 'display', 'visibility']
      return names.map((name) => style.getPropertyValue(name)).join(' ')
    }
    return [element, ...element.querySelectorAll('*')].map((node) => [read(node), read(node, '::before'), read(node, '::after')].join('\n'))
  })
}

/** Presses one thing after another before the page draws again, so what the first one closes is still closing. */
async function inOneGo(page: Page, presses: Locator[]) {
  const targets = await Promise.all(presses.map((press) => press.elementHandle()))
  await page.evaluate(async (elements) => {
    for (const element of elements) {
      ;(element as HTMLElement).click()
      // React answers a press before the next task.
      await new Promise((resolve) => queueMicrotask(() => queueMicrotask(() => resolve(null))))
    }
  }, targets)
}

/** One computed value of an element, or of what `part` finds in it. */
function value(target: Locator, property: string, part?: string) {
  return target.evaluate((element, [name, selector]) => getComputedStyle(selector ? element.querySelector(selector)! : element).getPropertyValue(name!), [property, part] as const)
}

test.describe('on touch', () => {
  test.use({ viewport: devices['Pixel 7'].viewport, hasTouch: true, isMobile: true })

  const taps: { what: string; route: string; find: (preview: Locator) => Locator; twice?: boolean }[] = [
    { what: 'a Button', route: '/actions/button/demos/variants', find: (demo) => demo.getByRole('button', { name: 'Read Our Story' }) },
    { what: 'a solid Button', route: '/actions/button/demos/variants', find: (demo) => demo.getByRole('button', { name: 'Donate Now' }) },
    { what: 'a Link', route: '/actions/link/demos/kinds', find: (demo) => demo.getByRole('link', { name: 'trail conditions' }) },
    { what: 'a field', route: '/forms/input/demos/states', find: (demo) => demo.locator('[class*="_base"]:has(> input:not([aria-invalid="true"], [data-invalid], [readonly], :disabled))').first() },
    { what: 'a row', route: '/content/index-rows/demos/kinds', find: (demo) => demo.getByRole('link', { name: 'Birding' }) },
    // Pressed twice, a control that holds a state is back where it was.
    { what: 'a Toggle', route: '/actions/toggle/demos/groups', find: (demo) => demo.getByRole('button', { name: 'Dog Friendly' }), twice: true },
    { what: 'a Checkbox', route: '/forms/checkbox/demos/kinds', find: (demo) => demo.locator('label', { hasText: 'Heron Print' }), twice: true },
  ]

  for (const { what, route, find, twice } of taps) {
    test(`${what} is back at rest after a tap`, async ({ page }) => {
      // Twice: Chromium keeps `:hover` past a blur only from the second page of a context on.
      await preview(page, route)
      const target = find(await preview(page, route))
      // A link stays on the page, so it can be looked at.
      await page.evaluate(() => document.addEventListener('click', (event) => (event.target as Element).closest('a') && event.preventDefault()))
      await target.scrollIntoViewIfNeeded()
      const rest = await paint(target)
      for (let tap = 0; tap < (twice ? 2 : 1); tap += 1) {
        await target.tap()
        await page.waitForTimeout(400)
      }
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
      expect(await target.evaluate((element) => element.matches(':hover')), 'the browser still has it hovered').toBe(true)
      await expect.poll(() => paint(target)).toEqual(rest)
    })
  }

  /**
   * Taps a control on and off, and hands back its looks at every frame by its
   * state, and how many frames the browser held `:active` for once the state
   * had landed. That is what the release mark is for, and Chromium only does
   * it from the second page of a context on, so the page is loaded twice.
   */
  async function tapTwice(page: Page, open: () => Promise<{ target: Locator; state: string; part: string; looks: string }>) {
    await open()
    const { target, state, part, looks } = await open()
    await target.scrollIntoViewIfNeeded()
    await target.evaluate(
      (element, [stateOf, partOf, property]) => {
        const seen = { looks: {} as Record<string, string[]>, held: 0 }
        Object.assign(window, { seen })
        const at = (selector: string) => (selector === '' ? element : (element.querySelector(selector) ?? element))
        const first = String(at(stateOf!.split('|')[0]!).getAttribute(stateOf!.split('|')[1]!))
        const look = () => {
          const now = String(at(stateOf!.split('|')[0]!).getAttribute(stateOf!.split('|')[1]!))
          const drawn = getComputedStyle(at(partOf!)).getPropertyValue(property!)
          if (!(seen.looks[now] ??= []).includes(drawn)) seen.looks[now]!.push(drawn)
          if (now !== first && element.matches(':active')) seen.held += 1
          requestAnimationFrame(look)
        }
        look()
      },
      [state, part, looks] as const
    )
    for (let tap = 0; tap < 2; tap += 1) {
      await target.tap()
      await page.waitForTimeout(500)
    }
    return page.evaluate(() => (window as unknown as { seen: { looks: Record<string, string[]>; held: number } }).seen)
  }

  /** Two-way controls: where their state is read (a part, and its attribute), and the paint a wrong direction would change. */
  const twoWay: { what: string; route: string; find: (page: Page) => Locator; state: string; part?: string; looks: string }[] = [
    { what: 'a Toggle', route: '/actions/toggle/demos/groups', find: (page) => page.getByRole('button', { name: 'Dog Friendly' }).first(), state: '|aria-pressed', looks: 'background-color' },
    { what: 'a Checkbox', route: '/forms/checkbox/demos/kinds', find: (page) => page.locator('label', { hasText: 'Heron Print' }).first(), state: '[role="checkbox"]|aria-checked', part: '[role="checkbox"]', looks: 'background-color' },
    { what: 'a Switch', route: '/forms/switch/demos/states', find: (page) => page.locator('label', { hasText: 'Trail Closures' }).first(), state: '[role="switch"]|aria-checked', part: '[role="switch"]', looks: 'background-color' },
    { what: 'a Map marker', route: '/data/map/demos/drawing', find: (page) => page.locator('button[class*="_marker"]').first(), state: '|aria-pressed', looks: 'color' },
    { what: 'an Accordion', route: '/disclosure/accordion/demos/variants', find: (page) => page.getByRole('button', { name: 'Ridge trail' }).first(), state: '|aria-expanded', part: 'svg', looks: '--glyph-turn' },
    { what: 'an Accordion with a plus, alone on its page', route: '/states/alone', find: (page) => page.getByRole('button', { name: 'Hours' }), state: '|aria-expanded', part: '[class*="_plus"]', looks: 'display' },
  ]

  for (const { what, route, find, state, part = '', looks } of twoWay) {
    test(`a tap never shows ${what} on its way back`, async ({ page }) => {
      const seen = await tapTwice(page, async () => {
        if (route.includes('/demos/')) await preview(page, route)
        else await page.goto(route, { waitUntil: 'networkidle' })
        return { target: find(page), state, part, looks }
      })
      expect(seen.held, 'the browser held the press past the new state').toBeGreaterThan(0)
      const states = Object.entries(seen.looks)
      expect(states).toHaveLength(2)
      // One look to each state from its first frame, and not the same one.
      for (const [name, drawn] of states) expect(drawn, `${name}: ${drawn.join(', ')}`).toHaveLength(1)
      expect(states[0]![1]).not.toEqual(states[1]![1])
    })
  }
})

test.describe('under a pointer', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  /** Presses and holds, reads, lets go, and reads again: a look the press gives and the state keeps. */
  async function press<T>(page: Page, target: Locator, read: () => Promise<T>) {
    await target.scrollIntoViewIfNeeded()
    const rest = await read()
    await target.hover()
    await page.mouse.down()
    await page.waitForTimeout(250)
    const held = await read()
    await page.mouse.up()
    await page.waitForTimeout(50)
    return { rest, held, after: await read() }
  }

  /** What a press gives and the state keeps; `both` where a second press takes it back. */
  const held: { what: string; route: string; find: (preview: Locator) => Locator; reads: [property: string, part?: string][]; both?: true }[] = [
    { what: 'a segment', route: '/actions/toggle/demos/groups', find: (demo) => demo.getByRole('button', { name: 'Grid', exact: true }), reads: [['background-color'], ['color']] },
    { what: 'a filter chip', route: '/actions/toggle/demos/groups', find: (demo) => demo.getByRole('button', { name: 'Dog Friendly' }), reads: [['background-color'], ['color'], ['border-top-color']], both: true },
    { what: 'a tab', route: '/navigation/tabs/demos/variants', find: (demo) => demo.getByRole('tab', { name: 'Stewardship' }), reads: [['color', '[class*="_label"]'], ['font-weight', '[class*="_label"]']] },
    { what: 'a checkbox', route: '/forms/checkbox/demos/kinds', find: (demo) => demo.locator('label', { hasText: 'Heron Print' }), reads: [['background-color', '[class*="_box"]'], ['border-top-color', '[class*="_box"]'], ['border-top-width', '[class*="_box"]']], both: true },
    { what: 'a radio pill', route: '/forms/radio/demos/kinds', find: (demo) => demo.locator('label', { hasText: 'Every Week' }), reads: [['background-color'], ['border-top-width'], ['color', '[class*="_label"]']] },
    { what: 'a switch', route: '/forms/switch/demos/states', find: (demo) => demo.locator('label', { hasText: 'Trail Closures' }), reads: [['background-color', '[class*="_track"]'], ['border-top-color', '[class*="_track"]'], ['background-color', '[class*="_thumb"]']], both: true },
    { what: 'a fold', route: '/disclosure/accordion/demos/variants', find: (demo) => demo.getByRole('button', { name: 'Ridge trail' }), reads: [['color', 'svg'], ['rotate', '[class*="_arrow"]']], both: true },
    { what: 'a folder', route: '/navigation/tree/demos/documents', find: (demo) => demo.getByRole('treeitem', { name: 'Policies' }).locator('> div'), reads: [['rotate', '[class*="_arrow"]']], both: true },
    { what: 'a Button that opens a dialog', route: '/overlays/dialog/demos/basic', find: (demo) => demo.locator('button', { hasText: 'Rename Trail' }).first(), reads: [['background-color'], ['color'], ['text-decoration-line', '[class*="_label"]']] },
    { what: 'a Map marker', route: '/data/map/demos/drawing', find: (demo) => demo.locator('button[class*="_marker"]').first(), reads: [['color']], both: true },
  ]

  for (const { what, route, find, reads } of held) {
    test(`${what} pressed is ${what} let go`, async ({ page }) => {
      const target = find(await preview(page, route))
      const read = () => Promise.all(reads.map(([property, part]) => value(target, property, part)))
      await target.hover()
      await page.waitForTimeout(250)
      const hovered = await read()
      const { held: down, after } = await press(page, target, read)
      expect(down, 'a press shows, beside a hover').not.toEqual(hovered)
      expect(after, 'and what it shows stays').toEqual(down)
    })
  }

  test('a day pressed is the day picked', async ({ page }) => {
    const demo = await preview(page, '/forms/date-field/demos/dates')
    await demo.getByRole('button', { name: 'Renewal date Mar 10, 2027' }).click()
    const day = page.getByRole('dialog', { name: 'Renewal date' }).getByRole('button', { name: 'Wednesday, March 17, 2027' })
    const picked = page.getByRole('dialog', { name: 'Renewal date' }).locator('[aria-pressed="true"]')
    const [ink, edge] = await Promise.all([value(picked, 'color'), value(picked, 'border-top-color')])
    const rest = await value(day, 'background-color')
    await day.hover()
    const hovered = await value(day, 'background-color')
    await page.mouse.down()
    await page.waitForTimeout(250)
    // The picked day's ink and edge, on its fill a step lighter.
    expect(await value(day, 'color')).toBe(ink)
    expect(await value(day, 'border-top-color')).toBe(edge)
    expect([rest, hovered]).not.toContain(await value(day, 'background-color'))
    await page.mouse.up()
  })

  for (const { what, route, find, reads } of held.filter(({ both }) => both)) {
    test(`${what} that is on is pressed toward off`, async ({ page }) => {
      const target = find(await preview(page, route))
      const read = () => Promise.all(reads.map(([property, part]) => value(target, property, part)))
      await target.click()
      await page.waitForTimeout(250)
      const on = await read()
      const { held: down, after } = await press(page, target, read)
      expect(down, 'a press shows').not.toEqual(on)
      expect(after, 'and what it shows stays').toEqual(down)
    })
  }

  test('a press that leaves no state keeps a look of its own', async ({ page }) => {
    const buttons = await preview(page, '/actions/button/demos/variants')
    const outline = buttons.getByRole('button', { name: 'Read Our Story' })
    const ink = await value(outline, 'color')
    const pair = await press(page, outline, () => value(outline, 'background-color'))
    expect(pair.held, 'the inverse pair').toBe(ink)
    expect(pair.after, 'gone with the press').not.toBe(ink)

    const link = (await preview(page, '/actions/link/demos/kinds')).getByRole('link', { name: 'trail conditions' })
    await page.evaluate(() => document.addEventListener('click', (event) => (event.target as Element).closest('a') && event.preventDefault()))
    const line = await press(page, link, () => value(link, 'text-decoration-thickness'))
    expect(line.held).toBe('2px')
    expect(line.held).not.toBe(line.rest)
  })

  test.describe('on what no demo shows', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/states', { waitUntil: 'networkidle' })
    })

    for (const { group, item, stays } of [
      { group: 'Theme', item: 'Light', stays: true },
      { group: 'Size', item: 'Small', stays: false },
    ]) {
      test(`the selected half of a switcher ${stays ? 'that keeps one on doesn’t change' : 'that can be cleared turns off'}`, async ({ page }) => {
        const toggle = page.getByRole('group', { name: group }).getByRole('button', { name: item })
        const read = () => Promise.all([value(toggle, 'background-color'), value(toggle, 'color'), value(toggle, 'border-top-width'), value(toggle, 'border-top-color')])
        await toggle.hover()
        const hovered = await read()
        const { held: down, after } = await press(page, toggle, read)
        await expect(toggle).toHaveAttribute('aria-pressed', String(stays))
        if (stays) {
          expect(down).toEqual(hovered)
          expect(after).toEqual(hovered)
        } else {
          expect(down).not.toEqual(hovered)
          expect(after[0]).toBe(down[0])
        }
      })
    }

    test('an icon in a switcher pressed toward off draws no edge', async ({ page }) => {
      const toggle = page.getByRole('group', { name: 'Style' }).getByRole('button', { name: 'Zoom' })
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-pressed', 'true')
      const ground = await toggle.evaluate((element) => {
        const probe = element.appendChild(document.createElement('i'))
        probe.style.color = 'var(--role-ground)'
        return getComputedStyle(probe).color
      })
      const { held: down } = await press(page, toggle, () => Promise.all([value(toggle, 'border-top-color'), value(toggle, 'background-color')]))
      expect(down).toEqual([ground, 'rgba(0, 0, 0, 0)'])
    })

    for (const role of ['checkbox', 'radio', 'switch'] as const) {
      test(`a link in a ${role}’s label is no press on the ${role}`, async ({ page }) => {
        const label = page.locator('label', { has: page.getByRole(role) }).filter({ hasText: 'I agree to' })
        const control = label.getByRole(role)
        const read = () => Promise.all([value(control, 'background-color'), value(control, 'border-top-color'), value(control, 'border-top-width')])
        const link = label.getByRole('link')
        await link.hover()
        const hovered = await read()
        await page.mouse.down()
        await page.waitForTimeout(250)
        expect(await read()).toEqual(hovered)
        await page.mouse.up()
        // And the rest of the label is.
        await label.getByText('I agree to').hover({ position: { x: 4, y: 8 } })
        await page.mouse.down()
        await page.waitForTimeout(250)
        expect(await read()).not.toEqual(hovered)
        await page.mouse.up()
      })
    }

    test('a tree that picks nothing shows no picked bar', async ({ page }) => {
      const tree = page.getByRole('tree', { name: 'Contents' })
      const bar = (row: Locator) => row.evaluate((element) => getComputedStyle(element, '::before').borderInlineStartWidth)
      const line = (row: Locator) => value(row, 'text-decoration-line', '[class*="_label"]')
      for (const { name, answers } of [
        { name: 'Budget', answers: 'underline' },
        { name: 'Records', answers: 'none' },
      ]) {
        const row = tree.getByRole('treeitem', { name, exact: name === 'Budget' }).first().locator('> div')
        await row.hover()
        await page.mouse.down()
        await page.waitForTimeout(250)
        expect(await bar(row)).toBe('0px')
        expect(await line(row)).toBe(answers)
        await page.mouse.up()
      }
    })

    test('the bar of Tabs has nowhere to travel as they load', async ({ page }) => {
      await page.addInitScript(() => {
        const marks: number[] = []
        Object.assign(window, { marks })
        new MutationObserver((changes) => {
          for (const change of changes) if ((change.target as Element).hasAttribute('data-travel')) marks.push(performance.now())
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-travel'] })
      })
      await page.reload({ waitUntil: 'networkidle' })
      const marks = () => page.evaluate(() => (window as unknown as { marks: number[] }).marks.length)
      await expect(page.getByRole('tab', { name: 'Map' })).toHaveAttribute('aria-selected', 'true')
      expect(await marks()).toBe(0)
      await page.getByRole('tab', { name: 'Notes' }).click()
      expect(await marks()).toBe(1)
    })
  })
})

test.describe('focus', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test.beforeEach(async ({ page }) => {
    await page.goto('/states', { waitUntil: 'networkidle' })
  })

  test('goes back to what opened the dialog: its trigger, or else its source', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Its Own Trigger' })
    const source = page.getByRole('button', { name: 'Something Else' })
    const dialog = page.getByRole('dialog', { name: 'Either way' })
    for (const opener of [trigger, source, trigger, source]) {
      await opener.click()
      await expect(dialog).toBeVisible()
      await page.waitForTimeout(500)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
      await expect(opener).toBeFocused()
    }
  })

  test('and the panel grows from it', async ({ page }) => {
    // Slow and even, so its first frames are still round the control it left.
    await page.addStyleTag({ content: ':root { --fgd-duration-expand-surface: 4000ms !important; --fgd-ease-expand: linear !important }' })
    const dialog = page.getByRole('dialog', { name: 'Either way' })
    const openers = [page.getByRole('button', { name: 'Its Own Trigger' }), page.getByRole('button', { name: 'Something Else' })]
    for (const [index, opener] of openers.entries()) {
      await opener.scrollIntoViewIfNeeded()
      // Before the press: the page is out of reach while the dialog is open.
      const [own, other] = await Promise.all([opener.boundingBox(), openers[1 - index]!.boundingBox()])
      const first = page.evaluate(
        () =>
          new Promise<{ top: number; left: number }>((resolve) => {
            const look = () => {
              const frame = document.querySelector('[data-running]')?.getBoundingClientRect()
              if (frame && frame.width > 0) resolve({ top: frame.top, left: frame.left })
              else requestAnimationFrame(look)
            }
            look()
          })
      )
      await opener.click()
      const at = await first
      const away = (box: { x: number; y: number } | null) => Math.hypot(at.left - box!.x, at.top - box!.y)
      expect(away(own)).toBeLessThan(30)
      expect(away(other)).toBeGreaterThan(40)
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  })

  test('goes to the trigger also where the app opens the dialog a while after the press', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Opens Later' })
    const dialog = page.getByRole('dialog', { name: 'Later' })
    await trigger.click()
    await expect(dialog).toBeVisible()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('and to the source after a press on the trigger that came to nothing', async ({ page }) => {
    const source = page.getByRole('button', { name: 'Answers', exact: true })
    const dialog = page.getByRole('dialog', { name: 'Answered' })
    await page.getByRole('button', { name: 'Never Answers' }).click()
    await source.click()
    await expect(dialog).toBeVisible()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(source).toBeFocused()
  })

  test('and to the trigger when the source is another one by then', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Swaps Its Source' })
    const dialog = page.getByRole('dialog', { name: 'Swapped' })
    await trigger.click()
    await expect(dialog).toBeVisible()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('and the dialog holds on to nothing of a page that has gone', async ({ page }) => {
    await page.evaluate(() => {
      const old = [...document.querySelectorAll('section[aria-label="Old Page"] button')].map((control) => new WeakRef(control))
      Object.assign(window, { old: () => old.filter((control) => control.deref()).length })
    })
    const held = () => page.evaluate(() => (window as unknown as { old: () => number }).old())
    await page.getByRole('button', { name: 'Ask Here' }).click()
    await expect(page.getByRole('dialog', { name: 'Kept' })).toBeVisible()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Kept' })).toHaveCount(0)
    expect(await held()).toBe(2)
    await page.getByRole('button', { name: 'Next Page' }).click()
    await expect(page.getByRole('button', { name: 'Ask Here' })).toHaveCount(0)
    await expect
      .poll(async () => {
        await page.requestGC()
        return held()
      })
      .toBe(0)
  })

  test('goes to a source that only script can focus', async ({ page }) => {
    const source = page.getByRole('button', { name: 'Second Tool' })
    await source.click()
    await expect(page.getByRole('dialog', { name: 'Its options' })).toBeVisible()
    await page.waitForTimeout(500)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(source).toBeFocused()
  })

  test('goes to the control beside a source that can take it no longer', async ({ page }) => {
    await page.getByRole('button', { name: 'Send Once' }).click()
    await page.getByRole('dialog', { name: 'Send it?' }).getByRole('button', { name: 'Yes' }).click()
    await expect(page.getByRole('dialog', { name: 'Send it?' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Send Once' })).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Beside It' })).toBeFocused()
  })

  for (const { held: how, rows } of [
    { held: 'emptied', rows: ['Aster', 'Birch', 'Clover'] },
    { held: 'left as it was', rows: ['Dahlia', 'Elder', 'Fern'] },
  ]) {
    test(`goes on to the nearest control when the source goes with its row, its ref ${how}`, async ({ page }) => {
      const [first, middle, last] = rows as [string, string, string]
      // To the row after it, then, from the end of the list, to the one before; and past the list once that is empty.
      for (const { gone, next } of [
        { gone: middle, next: `Remove ${last}` },
        { gone: last, next: `Remove ${first}` },
        { gone: first, next: `Add After ${last}` },
      ]) {
        await page.getByRole('button', { name: `Remove ${gone}` }).press('Enter')
        await page.getByRole('dialog', { name: `Remove ${gone}?` }).getByRole('button', { name: 'Yes' }).press('Enter')
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await expect(page.getByRole('button', { name: `Remove ${gone}` })).toHaveCount(0)
        await expect(page.getByRole('button', { name: next })).toBeFocused()
      }
    })
  }

  test('and to one of the page, not of a toast over it', async ({ page }) => {
    // Nothing but the source is left in the page's main part, and one control in its header, so the next one after it is the toast's.
    await page.locator('main').evaluate((main) => {
      for (const child of main.children) (child as HTMLElement).hidden = !child.textContent.startsWith('Send Once')
      const beside = [...main.querySelectorAll('button')].find((button) => button.textContent === 'Beside It')
      beside!.hidden = true
      document.body.prepend(document.createElement('header'))
      document.querySelector('header')!.append(document.createElement('button'))
      document.querySelector('header button')!.textContent = 'In the Header'
    })
    await page.getByRole('button', { name: 'Send Once' }).click()
    await page.getByRole('dialog', { name: 'Send it?' }).getByRole('button', { name: 'Yes' }).click()
    await expect(page.getByRole('dialog', { name: 'Send it?' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Take It Back' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'In the Header' })).toBeFocused()
  })

  test('goes to a folder the app closes around it, whose rows can’t be reached meanwhile', async ({ page }) => {
    await page.addStyleTag({ content: ':root { --fgd-duration-disclosure: 1200ms !important }' })
    const tree = page.getByRole('tree', { name: 'Contents' })
    await page.getByRole('button', { name: 'Close Records Soon' }).click()
    await tree.getByRole('treeitem', { name: 'Budget' }).focus()
    const records = tree.getByRole('treeitem', { name: /^Records/ })
    await expect(records).toHaveAttribute('aria-expanded', 'false')
    await expect(records).toBeFocused()
    await expect(tree.locator('[role="group"]')).toHaveAttribute('inert')
    await page.keyboard.press('ArrowDown')
    await expect(tree.getByRole('treeitem', { name: 'Handbook' })).toBeFocused()
  })

  test('stays on a control at the end of a folder’s row that folds it', async ({ page }) => {
    const tree = page.getByRole('tree', { name: 'Archive' })
    const fold = tree.getByRole('button', { name: 'Fold' })
    await fold.click()
    // One folder inside another: the row it is in belongs to the outer one's rows, which are open.
    await expect(tree.getByRole('treeitem', { name: /^Last Year/ })).toHaveAttribute('aria-expanded', 'false')
    await expect(tree.getByRole('treeitem', { name: 'Agenda' })).toHaveCount(0)
    await expect(fold).toBeFocused()
  })

  test('a row two fields fail in is asked to open once', async ({ page }) => {
    const names = page.getByRole('button', { name: 'Names', exact: true })
    const save = page.getByRole('button', { name: 'Save the Names' })
    await save.click()
    await expect(names).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('Asked to open')).toHaveText('Asked to open 1 times')
    await expect(page.getByRole('textbox', { name: 'First Name' })).toBeFocused()
    // And while it is still closing.
    await inOneGo(page, [names, save])
    await expect(page.getByText('Asked to open')).toHaveText('Asked to open 2 times')
    await page.waitForTimeout(400)
    await expect(names).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByText('Asked to open')).toHaveText('Asked to open 2 times')
    await expect(page.getByRole('textbox', { name: 'First Name' })).toBeFocused()
  })

  test('goes to the row’s trigger where the app won’t open a row that is closing again', async ({ page }) => {
    const code = page.getByRole('button', { name: 'Code', exact: true })
    await inOneGo(page, [code, page.getByRole('button', { name: 'Save the Code' })])
    await expect(code).toHaveAttribute('aria-expanded', 'false')
    await expect(page.getByRole('textbox', { name: 'Door Code' })).toBeHidden()
    await page.waitForTimeout(400)
    await expect(code).toBeFocused()
  })
})
