import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { Accordion, AccordionItem } from '../src/disclosure/accordion/index.ts'
import { Select } from '../src/forms/select/index.ts'
import { Tabs, TabsList, TabsPanel, TabsTab } from '../src/navigation/tabs/index.ts'

const row = (props) => render(h(Accordion, null, h(AccordionItem, { title: 'Officers', ...props }, 'Seven people')))

test("an accordion row's description is read in its button, and the title alone names its panel", () => {
  const html = row({ description: 'Elected each June' })
  const [, titleId] = html.match(/<span id="([^"]+)"[^>]*>Officers</) ?? []
  assert.ok(titleId)
  const [button] = html.match(/<button.*<\/button>/)
  assert.match(button, /Officers<\/span><span class="[^"]*">Elected each June</)
  const [panel] = html.match(/<div[^>]*role="region"[^>]*>/)
  assert.ok(panel.includes(`aria-labelledby="${titleId}"`), panel)
})

test("a Select's chosen option keeps its name in a box of its own beside a swatch", () => {
  const items = [{ value: 'moss', label: 'Moss Green', swatch: '#4a5d23' }]
  assert.match(render(h(Select, { items, defaultValue: 'moss' })), /<span class="swatchLabel">Moss Green<\/span>/)
})


test("a closed tab panel is not inert in the server's HTML, where scripting may be off and every panel shows", () => {
  const html = render(
    h(
      Tabs,
      { defaultValue: 'one' },
      h(TabsList, null, h(TabsTab, { value: 'one' }, 'One'), h(TabsTab, { value: 'two' }, 'Two')),
      h(TabsPanel, { value: 'one' }, 'First'),
      h(TabsPanel, { value: 'two' }, h('a', { href: '/there' }, 'Second')),
    ),
  )
  const panels = html.match(/<div[^>]*role="tabpanel"[^>]*>/g) ?? []
  const closed = panels.find((panel) => /\shidden(=|\s|>)/.test(panel))
  assert.equal(panels.length, 2, html)
  assert.ok(closed, panels.join('\n'))
  assert.ok(!/\sinert(=|\s|>)/.test(closed), closed)
})
