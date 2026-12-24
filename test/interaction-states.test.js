import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import postcss from 'postcss'

/*
 * Hover and pressed, over every stylesheet [D271]:
 * - a hover sits inside `@media (--fgd-hover)`, since a touch browser keeps
 *   `:hover` on the last thing tapped;
 * - what answers a hover answers a press, the one thing touch has;
 * - and under a pointer, where both match, the press is the one that shows.
 */
const root = path.join(import.meta.dirname, '..')
const stylesheets = ['src', 'docs/app', 'docs/components'].flatMap((folder) =>
  readdirSync(path.join(root, folder), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.css'))
    .map((file) => `${folder}/${file}`)
)

/**
 * Where a press shows on another part than the hover does, by the stylesheet,
 * then the part hovered and the part its hover paints: the part the press
 * paints, as a class of the same stylesheet, or in words where it is painted
 * elsewhere.
 */
const FOLD = 'the disclosure glyph turns, in collapsible.module.css'
const elsewhere = {
  'src/utils/reset.css': { '* *': 'a scrollbar, which no press is on' },
  'src/actions/button/button.module.css': { '.outline .label': '.outline', '.textDestructive .label': '.label' },
  'src/actions/toggle/toggle.module.css': { '.outline .outline': '.base', '.segment .segment': '.base', '.outline .label': '.base', '.segment .label': '.base' },
  'src/content/code-block/code-block.module.css': { '.toggle .toggleLabel': FOLD, '.transformToggle span': '.transformToggle' },
  'src/content/index-rows/index-rows.module.css': { '.trigger .triggerLabel': '.trigger' },
  'src/data/editable-table/editable-table.module.css': { '.cellButton .cellText': '.cellButton' },
  'src/disclosure/accordion/accordion.module.css': { '.trigger .title': '.plus' },
  'src/disclosure/collapsible/collapsible.module.css': { '.trigger .label': FOLD, '.glyphHost .glyph': FOLD },
  'src/disclosure/faq/faq.module.css': { '.trigger .question': '.openBar' },
  'src/feedback/toast/toast.module.css': { '.actionDestructive .actionDestructive': '.action' },
  'src/forms/checkbox/checkbox.module.css': { '.base .label': '.box' },
  'src/forms/radio/radio.module.css': { '.standard .label': '.circle', '.kindSwatch .label': '.swatch' },
  'src/forms/slider/slider.module.css': { '.thumb .thumb': 'its own [data-dragging]' },
  'src/forms/switch/switch.module.css': { '.base .label': '.track' },
  'src/navigation/nav-drawer/nav-drawer.module.css': { '.groupRow .rowLabel': FOLD, '.close .closeLabel': '.close' },
  'src/navigation/navigation-menu/navigation-menu.module.css': { '.trigger .label': '.trigger', '.barLink .label': '.barLink', '.categoryTrigger .categoryLabel': '.categoryTrigger' },
  'src/navigation/sidebar-nav/sidebar-nav.module.css': { '.headingTrigger .heading': FOLD },
  'src/navigation/stepper/stepper.module.css': { '.back .name': '.marker' },
  'src/navigation/tabs/tabs.module.css': { '.tab .labelText': '.label' },
  'src/page/section-bar/section-bar.module.css': { '.glyph svg': FOLD, '.jumpTrigger .jumpLabel': '.jumpIndicator', '.stairLink .stairLink': 'the Link it is' },
}

/** The hover's paint stays under the pointer while pressed: `file selector property`. */
const kept = new Set([
  // Its open row keeps the hover's ink under the pointer too.
  'src/content/index-rows/index-rows.module.css .trigger color',
])

/** Splits at top-level commas. */
function split(selector) {
  const parts = ['']
  let depth = 0
  for (const char of selector) {
    if (char === '(' || char === '[') depth += 1
    if (char === ')' || char === ']') depth -= 1
    if (char === ',' && depth === 0) parts.push('')
    else parts[parts.length - 1] += char
  }
  return parts.map((part) => part.trim().replace(/\s+/g, ' '))
}

/** Drops every `name(…)` group, nested parentheses and all. */
function without(selector, name) {
  let out = ''
  for (let i = 0; i < selector.length; i += 1) {
    if (!selector.startsWith(`${name}(`, i)) {
      out += selector[i]
      continue
    }
    let depth = 0
    for (i += name.length; i < selector.length; i += 1) {
      if (selector[i] === '(') depth += 1
      if (selector[i] === ')') depth -= 1
      if (depth === 0) break
    }
  }
  return out
}

/** `[classes and the like, elements]`; no id is ever used. `:is()`, `:not()` and `:has()` count as their heaviest argument. */
function specificity(selector) {
  let [classes, elements] = [0, 0]
  let rest = selector
  for (const name of [':not', ':is', ':has', ':where', ':global']) {
    for (let at = rest.indexOf(`${name}(`); at !== -1; at = rest.indexOf(`${name}(`)) {
      let depth = 0
      let end = at + name.length
      for (; end < rest.length; end += 1) {
        if (rest[end] === '(') depth += 1
        if (rest[end] === ')') depth -= 1
        if (depth === 0) break
      }
      if (name !== ':where') {
        const heaviest = split(rest.slice(at + name.length + 1, end))
          .map(specificity)
          .sort((a, b) => b[0] - a[0] || b[1] - a[1])[0]
        classes += heaviest[0]
        elements += heaviest[1]
      }
      rest = rest.slice(0, at) + rest.slice(end + 1)
    }
  }
  elements += rest.match(/::[\w-]+/g)?.length ?? 0
  rest = rest.replace(/::[\w-]+/g, '')
  classes += rest.match(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g)?.length ?? 0
  elements += rest.replace(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g, ' ').match(/[a-z][\w-]*/gi)?.length ?? 0
  return [classes, elements]
}

const rules = stylesheets.flatMap((file) => {
  const found = []
  let order = 0
  postcss.parse(readFileSync(path.join(root, file), 'utf8'), { from: file }).walkRules((rule) => {
    const media = []
    let layer = ''
    for (let node = rule.parent; node && node.type !== 'root'; node = node.parent) {
      if (node.type === 'atrule' && node.name === 'layer') layer = node.params
      else if (node.type === 'atrule') media.push(node.params)
    }
    order += 1
    for (const selector of split(rule.selector)) {
      found.push({ file, line: rule.source.start.line, order, layer, media: media.join(' '), queries: media, selector, rule })
    }
  })
  return found
})

const state = (name) => (entry) => without(without(entry.selector, ':not'), ':has').includes(name) && entry.layer !== 'print'
const hovers = rules.filter(state(':hover'))
const presses = rules.filter(state(':active'))

/** A selector's compounds, first to last, `:not()` and `:has()` left out. */
const compounds = (selector) =>
  without(without(selector, ':not'), ':has')
    .split(/\s*[>+~]\s*|\s+(?![^(]*\))/)
    .filter(Boolean)

/** A compound's classes; without one, its elements. */
const names = (compound = '') =>
  compound.match(/\.[\w-]+/g) ?? compound.replace(/::?[a-z-]+(?=[^\w-(]|$)/g, '').replace(/:is/g, '').match(/[a-z&]+/g) ?? []

/** What carries the state, and what the rule paints. */
function parts(selector, name) {
  const all = compounds(selector)
  return { host: names(all.find((part) => part.includes(name))), painted: names(all.at(-1)) }
}

test('a hover is only for a pointer that can hover', () => {
  assert.ok(hovers.length > 80, 'the hovers were read')
  const guards = new Set(['(--fgd-hover)', '(--forcedColors) and (--fgd-hover)'])
  const unguarded = hovers.filter((entry) => !entry.queries.some((query) => guards.has(query)))
  assert.deepEqual(unguarded.map((entry) => `${entry.file}:${entry.line} ${entry.selector}`), [])
})

test('what answers a hover answers a press, on the part that changes', () => {
  const silent = new Set()
  for (const hover of hovers) {
    const { host, painted } = parts(hover.selector, ':hover')
    const known = elsewhere[hover.file] ?? {}
    if (known['* *']) continue
    const said = host.flatMap((from) => painted.map((part) => known[`${from} ${part}`])).find(Boolean)
    // Painted elsewhere, in words: there is no class here to look for.
    if (said && !said.startsWith('.')) continue
    const answers = presses.some((press) => {
      if (press.file !== hover.file) return false
      const pressed = parts(press.selector, ':active')
      if (said) return pressed.painted.includes(said) || pressed.host.includes(said)
      return pressed.host.some((part) => host.includes(part)) && pressed.painted.some((part) => painted.includes(part))
    })
    if (!answers) silent.add(`${hover.file} ${host} paints ${painted}`)
  }
  assert.deepEqual([...silent], [])
})

test('a press asks for no state that nothing sets', () => {
  const attributes = (selector) => selector.match(/\[[a-z-]+/g)?.map((name) => name.slice(1)) ?? []
  // What a stylesheet reads outside a press it reads from Base UI, ARIA or a component; what only a press reads, the component says.
  const known = new Set(rules.filter((entry) => !entry.selector.includes(':active')).flatMap((entry) => attributes(entry.selector)))
  for (const name of ['data-released', 'type', 'role']) known.add(name)
  const said = (file, name) => {
    const folder = path.join(root, path.dirname(file))
    return readdirSync(folder).some((entry) => entry.endsWith('.tsx') && readFileSync(path.join(folder, entry), 'utf8').includes(name))
  }
  const unknown = presses.flatMap((press) =>
    attributes(press.selector)
      .filter((name) => !known.has(name) && !said(press.file, name))
      .map((name) => `${press.file}:${press.line} [${name}]`)
  )
  assert.deepEqual(unknown, [])
})

test('a stylesheet that waits for the release mark has a component that sets it', () => {
  const waiting = [...new Set(rules.filter((entry) => entry.selector.includes('data-released')).map((entry) => entry.file))]
  assert.ok(waiting.length > 5, 'the marks were read')
  // Every one of its rows has a disclosure glyph, which brings the mark with it.
  const byGlyph = new Set(['src/disclosure/faq/faq.module.css'])
  const without = waiting.filter((file) => {
    const folder = path.join(root, path.dirname(file))
    const components = readdirSync(folder).filter((name) => name.endsWith('.tsx')).map((name) => readFileSync(path.join(folder, name), 'utf8'))
    return !components.some((source) => /^\s+useReleaseMark\(\)/m.test(source)) && !byGlyph.has(file)
  })
  assert.deepEqual(without, [])
})

test('where a hover and a press set the same thing, the press shows', () => {
  // What the two are on, whatever state else they ask for.
  const target = (selector) =>
    without(without(selector, ':not'), ':has')
      .replace(/:is\(:active[^)]*\)+|:hover|:active|\[[^\]]*\]/g, '')
      .trim()
  const beaten = []
  for (const hover of hovers) {
    if (/forcedColors/.test(hover.media) || /:not\([^)]*:active/.test(hover.selector)) continue
    for (const press of presses) {
      if (press.file !== hover.file || press.layer !== hover.layer || target(press.selector) !== target(hover.selector)) continue
      const [h, p] = [specificity(hover.selector), specificity(press.selector)]
      const wins = p[0] - h[0] || p[1] - h[1] || press.order - hover.order
      if (wins > 0) continue
      press.rule.each((node) => {
        if (node.type !== 'decl' || kept.has(`${press.file} ${target(press.selector)} ${node.prop}`)) return
        const same = hover.rule.nodes.find((other) => other.type === 'decl' && other.prop === node.prop)
        if (same && same.value !== node.value) beaten.push(`${press.file}:${press.line} ${press.selector} { ${node.prop} } loses to :${hover.line}`)
      })
    }
  }
  assert.deepEqual([...new Set(beaten)], [])
})
