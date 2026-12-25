import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import postcss from 'postcss'

/*
 * The bottom safe area [D272]. On Android it changes as the page scrolls, and
 * Chrome holds its own strip in place where a page it scrolls takes the value
 * in anything but an offset. So a bar docked there is padded by the most it
 * can be and hangs by what isn't there yet, both or neither; a modal sheet, on
 * the page only while the page behind it can't scroll, may pad itself by it.
 */
const src = path.join(import.meta.dirname, '../src')

/** A sticky bar has no margin of its own to stand on a panel with: its offset says so. */
const HANGS = /^calc\(env\(safe-area-inset-bottom, 0px\) - var\(--fgd-safe-block-end-max\)( \+ var\(--fgd-docked-panel, 0px\))?\)$/

/** The most there can be, less what a bar stands on: on a panel it is not at the screen's edge [D281]. */
const ON_ANOTHER = /^max\(0px, calc\(var\(--fgd-safe-block-end-max\) - var\(--fgd-docked-(foot|panel|browser), 0px\)\)\)$/

/** Every bar docked at the foot of a page that scrolls, by the rule it docks in: `[offset's rule, padding's rule]`. */
const docked = {
  'data/filter-bar/filter-bar.module.css': ['.selection', '.selection'],
  'feedback/toast/toast.module.css': ['.viewport', '.base'],
  'navigation/text-toolbar/text-toolbar.module.css': ['.bar', '.bar'],
  'overlays/docked-panel/docked-panel.module.css': ['.base', '.base'],
}

/** Every modal sheet, and the bottom padding of its sheet. */
const modal = {
  'navigation/nav-drawer/nav-drawer.module.css': 'var(--fgd-safe-block-start) env(safe-area-inset-bottom, 0px)',
  'overlays/dialog/dialog.module.css': 'var(--fgd-safe-block-start) env(safe-area-inset-bottom, 0px)',
  'overlays/search-dialog/search-dialog.module.css': /calc\(var\(--fgd-space-margin\) \+ env\(safe-area-inset-bottom, 0px\)\)/,
}

const declarations = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.css'))
  .flatMap((file) => {
    const found = []
    postcss.parse(readFileSync(path.join(src, file), 'utf8'), { from: file }).walkDecls((node) => {
      // A Docked Panel beside the page is at no foot.
      if (/--fgd-panel-beside-n-above/.test(node.parent.parent?.params)) return
      found.push({ file, at: `${file}:${node.source.start.line}`, rule: node.parent.selector, prop: node.prop, value: node.value.replace(/\s+/g, ' ') })
    })
    return found
  })

for (const [file, [offset, padding]] of Object.entries(docked)) {
  test(`${file} hangs by what isn't there yet, and is padded by the most there can be`, () => {
    const of = (rule, prop) => declarations.filter((node) => node.file === file && node.rule === rule && node.prop === prop).map((node) => node.value)
    const offsets = of(offset, 'inset-block-end')
    assert.equal(offsets.length, 1, 'one offset')
    assert.match(offsets[0], HANGS)
    // A length of the rule's own, `--toast-safe` say, is read as what it says.
    const pads = [...of(padding, 'padding-block-end'), ...of(padding, 'padding-block')].map((value) =>
      value.replace(/var\((--[a-z-]+-safe)\)/, (_, name) => {
        const [own] = of(padding, name)
        assert.match(own, ON_ANOTHER)
        return 'var(--fgd-safe-block-end-max)'
      })
    )
    assert.equal(pads.length, 1, 'one bottom padding')
    assert.match(pads[0], /var\(--fgd-safe-block-end-max\)\)?$/)
  })
}

test('a modal sheet pads itself by it', () => {
  for (const [file, padding] of Object.entries(modal)) {
    const pads = declarations.filter((node) => node.file === file && /^padding/.test(node.prop) && node.value.includes('safe-area-inset-bottom'))
    assert.equal(pads.length, 1, file)
    if (typeof padding === 'string') assert.equal(pads[0].value, padding, file)
    else assert.match(pads[0].value, padding, file)
  }
})

test('and nothing else reads it', () => {
  const known = new Set([...Object.keys(docked), ...Object.keys(modal)])
  const others = declarations.filter((node) => /safe-area-inset-bottom|--fgd-safe-block-end-max/.test(node.value) && !known.has(node.file) && node.prop !== '--fgd-safe-block-end-max')
  assert.deepEqual(others.map((node) => `${node.at} ${node.prop}`), [])
})
