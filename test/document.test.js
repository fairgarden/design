import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { DocumentHead, documentViewport, themeColor, themeFields, viewport } from '../src/utils/document.tsx'
import { emailScales } from '../src/utils/email/colors.ts'
import { presets } from '../src/utils/presets.ts'

const roles = readFileSync(path.join(import.meta.dirname, '../src/utils/roles.css'), 'utf8')

test('each theme color is its bright field’s ground, in the field’s fixed mode', () => {
  for (const field of themeFields) {
    const ground = roles.match(new RegExp(`\\[data-ground='${field}'\\] \\{\\s*--role-ground: var\\(--([a-z]+)(\\d+)\\);`))
    assert.ok(ground, `roles.css paints ${field}'s ground`)
    const [, scale, step] = ground
    const mode = presets[field].mode === 'always-dark' ? 'dark' : 'light'
    assert.equal(themeColor(field), emailScales[scale][mode][Number(step) - 1], field)
  }
})

test('the viewport is as wide as the device, at scale 1, and has a theme only when asked', () => {
  assert.deepEqual(viewport, { width: 'device-width', initialScale: 1 })
  assert.deepEqual(documentViewport({ theme: 'leaf' }), { width: 'device-width', initialScale: 1, themeColor: themeColor('leaf') })
})

test('the document head asks for the reader’s text size', () => {
  assert.equal(render(h(DocumentHead)), '<meta name="text-scale" content="scale"/>')
})
