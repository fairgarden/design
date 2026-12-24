import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { createCascade } from '../src/utils/email/cascade.ts'
import { emailScales } from '../src/utils/email/colors.ts'
import { groundEmailScope, rootEmailScope } from '../src/utils/email/scope.ts'
import { presets } from '../src/utils/presets.ts'

/*
 * The highlight [D279], in the cascade a browser runs (the email build has
 * it, on the same rules): behind every ink there is, on every ground and in
 * both modes, however the mode is said.
 */
const channel = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
const linear = (hex) => [1, 3, 5].map((at) => channel(Number.parseInt(hex.slice(at, at + 2), 16) / 255))
const luminance = (hex) => linear(hex).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((one, other) => other - one)
  return (light + 0.05) / (dark + 0.05)
}
/** OKLab, for how far apart two colors look: a yellow on cream is hardly darker than it. */
const lab = (hex) => {
  const [r, g, b] = linear(hex)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
const apart = (a, b) => Math.hypot(...lab(a).map((value, index) => value - lab(b)[index]))

/** How a page can come to a mode: the device's, the page's own over it, a preview wrapper's over both. */
const ways = {
  'light by the device': { mode: 'light', dark: false, root: {} },
  'dark by the device': { mode: 'dark', dark: true, root: {} },
  'dark by the page': { mode: 'light', dark: true, root: { 'data-theme': 'dark' } },
  'light by the page': { mode: 'dark', dark: false, root: { 'data-theme': 'light' } },
  'light by a wrapper': { mode: 'dark', dark: false, root: {}, wrapper: { 'data-theme': 'light' } },
}

/** Every ground, each way: what its variables come to. */
function* scopes() {
  for (const [way, { mode, dark, root, wrapper }] of Object.entries(ways)) {
    for (const preset of Object.keys(presets)) {
      const { scope } = groundEmailScope(rootEmailScope(), { preset, kind: presets[preset].family === 'field' ? 'field' : 'band' })
      const chain = [{ root: true, attributes: root }, ...(wrapper ? [{ attributes: wrapper }] : []), scope.chain.at(-1)]
      const fixed = presets[preset].mode
      yield { at: `${preset}, ${way}`, isDark: fixed === 'always-dark' || (dark && fixed === 'follows'), read: createCascade(chain, mode) }
    }
  }
}

test('a highlight is yellow, one step in each mode, on every ground', () => {
  const { light, dark } = emailScales.yellow
  for (const { at, isDark, read } of scopes()) {
    assert.equal(read('--role-highlight'), isDark ? dark[4] : light[4], at)
    assert.equal(read('--role-highlight-current'), isDark ? dark[5] : light[8], at)
  }
})

test('every ink reads on a highlight, and the highlight shows on its ground', () => {
  for (const { at, read } of scopes()) {
    const ground = read('--role-ground')
    for (const fill of ['--role-highlight', '--role-highlight-current']) {
      const on = (ink) => contrast(read(ink), read(fill))
      assert.ok(on('--primary12') >= 7, `${at}: words on ${fill}, ${on('--primary12').toFixed(2)}`)
      assert.ok(on('--role-muted') >= 4.5, `${at}: a deletion's words on ${fill}, ${on('--role-muted').toFixed(2)}`)
      for (const line of ['--role-danger-text', '--role-success-text', '--role-highlight-edge']) {
        assert.ok(on(line) >= 3, `${at}: ${line} on ${fill}, ${on(line).toFixed(2)}`)
      }
      assert.ok(apart(read(fill), ground) >= 0.07, `${at}: ${fill} on its ground, ${apart(read(fill), ground).toFixed(3)}`)
    }
    const edge = contrast(read('--role-highlight-edge'), ground)
    assert.ok(edge >= 3, `${at}: its edge on the ground, ${edge.toFixed(2)}`)
  }
})

test('a link in a highlight still shows, by its line at rest and by its words under a pointer', () => {
  const css = readFileSync(new URL('../src/utils/reset.css', import.meta.url), 'utf8')
  const rule = /:where\(mark\) \{([^}]*)\}/.exec(css)?.[1] ?? ''
  /** What one of a link's inks is there: the scope's own, unless the rule gives another. */
  const inMark = (role) => new RegExp(`${role}: var\\((--[\\w-]+)\\)`).exec(rule)?.[1] ?? role
  for (const { at, read } of scopes()) {
    for (const fill of ['--role-highlight', '--role-highlight-current']) {
      const [line, words] = ['--role-accent', '--role-link-hover'].map((role) => contrast(read(inMark(role)), read(fill)))
      assert.ok(line >= 3, `${at}: a link's line on ${fill}, ${line.toFixed(2)}`)
      assert.ok(words >= 4.5, `${at}: a hovered link's words on ${fill}, ${words.toFixed(2)}`)
    }
  }
})

test('in print a highlight has no fill, and black ends', () => {
  for (const preset of Object.keys(presets)) {
    const { scope } = groundEmailScope(rootEmailScope(), { preset })
    const read = createCascade(scope.chain, 'print')
    assert.deepEqual(['--role-highlight', '--role-highlight-current', '--role-highlight-edge'].map(read), ['#fff', '#fff', '#000'], preset)
  }
})
