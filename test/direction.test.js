import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import postcss from 'postcss'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { Column, Row } from 'react-email'

import { Link as WebLink } from '../src/actions/link/index.ts'
import { Chart } from '../src/data/chart/index.ts'
import { Alert } from '../src/email/alert/index.ts'
import { Email } from '../src/email/email/index.ts'
import { IndexRow, IndexRows, IndexRowTitle } from '../src/email/index-rows/index.ts'
import { Link } from '../src/email/link/index.ts'
import { Meter } from '../src/email/meter/index.ts'
import { ProfileLinks } from '../src/email/profile/index.ts'
import { Quote, QuoteText } from '../src/email/quote/index.ts'
import { Section } from '../src/email/section/index.ts'
import { SpecGrid, SpecGridItem } from '../src/email/spec-grid/index.ts'
import { SpecList, SpecListItem } from '../src/email/spec-list/index.ts'
import { Stack } from '../src/email/stack/index.ts'
import { Stat, StatBlock } from '../src/email/stat/index.ts'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../src/email/table/index.ts'
import { Text } from '../src/email/text/index.ts'
import { ClientProvider } from '../src/utils/ClientProvider.tsx'
import { scriptOf } from '../src/utils/direction.ts'
import { mirrorStyle } from '../src/utils/email/mirror.ts'

/*
 * Every stylesheet lays out from the inline start, so a page mirrors under
 * `dir="rtl"`. A physical side is for what is physical: a map's coordinates,
 * a place measured from the viewport, Base UI's own `left` and `right`. It
 * says so in a comment in its rule (or above it) that names the direction,
 * or is one of the centrings below, which read the same from either side.
 */
const src = path.join(import.meta.dirname, '../src')
const stylesheets = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.css') && !file.startsWith('utils/colors'))

const physicalProperty = /^(left|right|(margin|padding|border|scroll-margin|scroll-padding)-(left|right)(-.+)?|border-(top|bottom)-(left|right)-radius)$/
const physicalValue = { 'text-align': /^(left|right)$/, float: /^(left|right)$/, clear: /^(left|right)$/, 'object-position': /\b(left|right)\b/ }
const fourSides = /^(margin|padding|inset|border-(width|style|color)|scroll-(margin|padding))$/
const explained = /right-to-left|physical|mirror|whichever way/i

/** A value's parts at its top level. */
const parts = (value) => postcss.list.space(value)

/** Why a declaration doesn't mirror, or nothing where it does. */
function physical({ prop, value, parent }) {
  const own = (name) => parent.nodes.find((node) => node.prop === name)?.value
  const centred = (own('translate') ?? '').startsWith('-50%')
  if (prop === 'left' && value === '50%' && centred) return
  if (/^inset-inline(-start|-end)?$/.test(prop) && value === '50%' && centred) {
    return 'centres with `translate: -50%`, which is physical: take `left: 50%`'
  }
  if (physicalProperty.test(prop)) return `takes the inline start or end in place of \`${prop}\``
  if (physicalValue[prop]?.test(value)) return `takes \`start\` or \`end\` in place of \`${value}\``
  if (fourSides.test(prop)) {
    const [, right, , left] = parts(value)
    if (left !== undefined && left !== right) return `sets its left and right apart in \`${prop}\`: take the -inline and -block forms`
  }
}

const comments = (rule) => {
  const before = rule.prev()
  const inside = rule.nodes.filter((node) => node.type === 'comment')
  return [...(before?.type === 'comment' ? [before] : []), ...inside].map((comment) => comment.text).join(' ')
}

for (const file of stylesheets) {
  test(`${file} mirrors right to left`, () => {
    const found = []
    const root = postcss.parse(readFileSync(path.join(src, file), 'utf8'), { from: file })
    root.walkDecls((declaration) => {
      const why = physical(declaration)
      // Base UI names the physical side a popup is on.
      const side = /\[data-side='(left|right)'\]/.test(declaration.parent.selector)
      if (why && !side && !explained.test(comments(declaration.parent))) found.push(`line ${declaration.source.start.line}: ${declaration.parent.selector} ${why}`)
    })
    root.walkRules(/:dir\(/, (rule) => {
      found.push(`line ${rule.source.start.line}: ${rule.selector} uses :dir(), which build tools rewrite as a list of languages: read --fgd-mirror (utils/tokens.css)`)
    })
    assert.deepEqual(found, [])
  })
}

const mirrored = [
  [{ marginLeft: '4px' }, { marginRight: '4px' }],
  [{ borderLeftWidth: '3px', borderLeftColor: 'red' }, { borderRightWidth: '3px', borderRightColor: 'red' }],
  [{ borderTopLeftRadius: 4 }, { borderTopRightRadius: 4 }],
  [{ textAlign: 'left' }, { textAlign: 'right' }],
  [{ textAlign: 'center' }, { textAlign: 'center' }],
  [{ padding: '1px 2px 3px 4px' }, { padding: '1px 4px 3px 2px' }],
  [{ padding: '1px 2px' }, { padding: '1px 2px' }],
  [{ margin: '0 calc((10px - 2px) / 2) 0 auto' }, { margin: '0 auto 0 calc((10px - 2px) / 2)' }],
  [{ borderColor: 'rgb(1, 2, 3) red blue rgb(4, 5, 6)' }, { borderColor: 'rgb(1, 2, 3) rgb(4, 5, 6) blue red' }],
  [{ borderRadius: '1px 2px 3px 4px' }, { borderRadius: '2px 1px 4px 3px' }],
  [{ borderRadius: '1px 2px' }, { borderRadius: '2px 1px 2px 1px' }],
  [{ borderRadius: '50%', lineHeight: '20px' }, { borderRadius: '50%', lineHeight: '20px' }],
]
for (const [style, twin] of mirrored) {
  test(`${JSON.stringify(style)} mirrors in an email`, () => {
    assert.deepEqual(mirrorStyle(style), twin)
    // Twice over it is itself again, written out where a shorthand was short.
    assert.deepEqual(mirrorStyle(mirrorStyle(twin)), twin)
  })
}

const email = (props, ...children) => render(h(Email, { fontOrigin: null, ...props }, h(Section, null, ...children)))

test('an email in a right-to-left language mirrors, and says its direction in its body too', () => {
  const notice = h(Alert, { status: 'info' }, 'تم الحفظ')
  const [ltr, rtl] = [email({ lang: 'en' }, notice), email({ lang: 'ar' }, notice)]
  assert.match(ltr, /border-left-width:3px/)
  assert.doesNotMatch(ltr, /border-right-width/)
  assert.match(rtl, /border-right-width:3px/)
  assert.doesNotMatch(rtl, /border-left-width|text-align:left/)
  // Gmail and Outlook.com drop the html element.
  assert.match(rtl, /<html[^>]* dir="rtl"[\s\S]*<body[\s\S]*<table[^>]* dir="rtl"[^>]*direction:rtl/)
  assert.match(ltr, /<body[\s\S]*<table[^>]* dir="ltr"/)
})

/** The sides the Alert's bar is drawn on, in the body and in the head's rules. */
const barSides = (html) => [...new Set(html.match(/border-(?:left|right)(?=-)/g))]
/** The parts of a `passage`, as the body has them. */
const partsOf = (html) => html.slice(html.indexOf('<body')).match(/<div data-part[\s\S]*?<\/div>/g).map((part) => part.replace(/^<div data-part="true"[^>]*>/, ''))
const passage = (dir) => [
  h(Alert, { status: 'danger', key: 'alert' }, 'Payment declined.'),
  h(Link, { href: 'https://example.org', kind: 'standalone', key: 'more' }, 'More'),
  h(Link, { href: 'https://example.org', external: true, key: 'source' }, 'Source'),
  h(Link, { href: 'tel:+18025550142', key: 'call' }, '(802) 555-0142'),
].map((part) => h('div', { 'data-part': true, dir, key: part.key }, part))

test('an email keeps what is marked left to right as it was written, its head rules and arrows too', () => {
  const kept = email({ lang: 'ar' }, passage('ltr'))
  const written = email({ lang: 'en' }, passage(undefined))
  assert.deepEqual(partsOf(kept), partsOf(written))
  assert.deepEqual(barSides(kept), ['border-left'])
  assert.doesNotMatch(kept, /matrix\(-1|<span dir/)
  const rules = (html) => html.slice(html.indexOf('</title>'), html.indexOf('<body')).match(/\.fg[^{]*\{[^}]*border-[^}]*\}/g)
  assert.deepEqual(rules(kept), rules(written))
})

test('an element marked right to left mirrors in a left-to-right email, its head rules and arrows too', () => {
  const html = email({ lang: 'en' }, passage('rtl'))
  assert.deepEqual(partsOf(html), partsOf(email({ lang: 'en', dir: 'rtl' }, passage(undefined))))
  assert.deepEqual(barSides(html), ['border-right'])
  assert.equal(html.match(/matrix\(-1/g).length, 2)
})

test('a passage in another direction is aligned to its own start, and stays centred where it is', () => {
  const style = (html) => html.match(/<div data-part="true"[^>]*style="([^"]*)"/)[1]
  const within = (lang, align, dir) => email({ lang }, h(Stack, { align }, h('div', { 'data-part': true, dir }, h('p', null, '…'))))
  assert.equal(style(within('ar', 'start', 'ltr')), 'direction:ltr;text-align:left')
  assert.equal(style(within('en', 'start', 'rtl')), 'direction:rtl;text-align:right')
  assert.equal(style(within('ar', 'center', 'ltr')), 'direction:ltr')
  // The attribute aligns text too, in a cell and a block; a table's places the table.
  const part = { 'data-part': true, dir: 'ltr' }
  const cell = (props, ...content) => h(Row, null, h(Column, props, ...content))
  const inside = (node) => style(email({ lang: 'ar' }, node))
  for (const around of [
    (node) => cell({ align: 'center' }, node),
    (node) => h('div', { align: 'center' }, node),
    (node) => h('center', null, node),
  ]) {
    assert.equal(inside(around(h('div', part, '…'))), 'direction:ltr')
  }
  assert.equal(inside(cell({ align: 'right' }, h('div', part, '…'))), 'direction:ltr;text-align:right')
  assert.equal(inside(h(Row, { align: 'center' }, h(Column, null, h('div', part, '…')))), 'direction:ltr;text-align:left')
  // An element's own alignment stands where it turns.
  const own = email({ lang: 'ar' }, cell({ align: 'center', dir: 'ltr', id: 'own' }, '…')).match(/<td[^>]*id="own"[^>]*>/)[0]
  assert.match(own, /align="center"/)
  assert.doesNotMatch(own, /text-align/)
  // In a line of text there is nothing to align.
  assert.match(email({ lang: 'ar' }, h('p', null, 'نص ', h('span', { dir: 'ltr' }, 'AB-12'))), /<span dir="ltr">AB-12/)
})

test('a part still knows the component it is in across a change of direction', () => {
  const rows = (dir) => email({ lang: 'en' }, h(IndexRows, { kind: 'ranked' }, h('div', { dir }, h(IndexRow, { rank: 7 }, h(IndexRowTitle, null, 'Title')))))
  for (const dir of [undefined, 'rtl']) assert.match(rows(dir), />7</)
})

const english = { dir: 'ltr', lang: 'en' }
const source = () => h(Link, { href: 'https://example.org', external: true }, 'Source')
/** A component of items, one of which is in an element of its own; `item` reads that one's markup. */
const collections = {
  SpecList: {
    of: (...items) => h(SpecList, null, ...items),
    first: h(SpecListItem, { label: 'اسم' }, 'حديقة'),
    second: () => h(SpecListItem, { label: 'SKU' }, 'AB-12 ', source()),
    item: /<table(?:(?!<table)[\s\S])*?SKU[\s\S]*?<\/table>/,
  },
  SpecGrid: {
    of: (...items) => h(SpecGrid, { columns: 1 }, ...items),
    first: h(SpecGridItem, { label: 'اسم' }, 'حديقة'),
    second: () => h(SpecGridItem, { label: 'SKU', icon: 'link' }, 'AB-12 ', source()),
    item: /<td(?:(?!<td)[\s\S])*?SKU[\s\S]*?<\/td>/,
  },
  StatBlock: {
    of: (...items) => h(StatBlock, null, ...items),
    first: h(Stat, { label: 'زوار', value: '12', deltaLabel: 'Up' }),
    second: () => h(Stat, { label: 'SKU', value: '86', unit: 'people', delta: '12%', deltaDirection: 'up', deltaLabel: 'Up', source: source() }),
    item: /<td[^>]*role="listitem"(?:(?!<td)[\s\S])*?SKU[\s\S]*?<\/td>/,
  },
}
for (const [name, { of, first, second, item }] of Object.entries(collections)) {
  test(`a ${name} keeps an item in an element of another direction, as that element has it`, () => {
    const html = email({ lang: 'ar' }, of(first, h('div', { key: 'own', ...english }, second())))
    for (const word of ['حديقة|زوار', 'SKU']) assert.match(html, new RegExp(word))
    // The item is the one an English email has, its head rules too, and says what it is.
    const [kept] = html.match(item)
    const [written] = email({ lang: 'en' }, of(first, second())).match(item)
    // Its alignment is said again: it would inherit the list's, on the list's side.
    if (name !== 'SpecList') assert.match(kept, /^<td dir="ltr" lang="en"[^>]*style="direction:ltr;text-align:left;/)
    assert.equal(kept.replace(' dir="ltr" lang="en"', '').replace('direction:ltr;text-align:left;', ''), written)
    assert.match(html, /(?:dir="ltr" lang="en"|lang="en" dir="ltr")[^>]*>[\s\S]*SKU/)
    // What is outside the component isn't collected by it.
    const beside = email({ lang: 'ar' }, of(first), second())
    assert.match(beside, /SKU/)
  })
}

test('a row of a Table keeps the direction and language it was written in', () => {
  const cell = (props, ...content) => h(TableCell, { key: 'cell', ...props }, ...content)
  const row = h(TableRow, { key: 'row' }, h(TableHeaderCell, { key: 'name' }, 'SKU'), cell(null, 'AB-12 ', source()))
  for (const strategy of ['fit', 'stack']) {
    const html = email(
      { lang: 'ar' },
      h(Table, { strategy }, h(TableHead, null, h(TableRow, null, h(TableHeaderCell, null, 'اسم'), h(TableHeaderCell, null, 'رمز'))), h(TableBody, null, h('div', english, row)))
    )
    assert.match(html, /<span dir="ltr" lang="en">SKU<\/span>/)
    assert.match(html, /<span dir="ltr" lang="en">AB-12 [\s\S]*?margin-left:0\.25em/)
    assert.doesNotMatch(html, /matrix\(-1/)
  }
})

test('a link or a paragraph a component rebuilds keeps its direction and language', () => {
  assert.match(email({ lang: 'ar' }, h(ProfileLinks, null, h('li', english, source()))), /<li dir="ltr" lang="en"/)
  const quote = email({ lang: 'ar' }, h(Quote, { kind: 'pull' }, h(QuoteText, null, h('p', { key: 'ar' }, 'نص'), h('p', { key: 'en', ...english }, 'Words'))))
  const [arabic, words] = quote.match(/<p[^>]*>(?=نص|Words)/g)
  assert.doesNotMatch(arabic, /italic| dir=/)
  assert.match(words, /dir="ltr" lang="en"/)
  assert.match(words, /font-style:italic/)
})

test("a passage in another language takes that language's type and numbers", () => {
  const texts = [h(Text, { type: 'h2', key: 'h2' }, 'X'), h(Text, { type: 'quote', key: 'quote' }, 'Y')]
  const type = (html) => {
    const [, size, line] = html.match(/<h2[^>]*font-size:([\d.]+)px;line-height:([\d.]+)px/)
    return { leading: Math.round((line / size) * 1000) / 1000, italic: /font-style:italic/.test(html) }
  }
  assert.deepEqual(type(email({ lang: 'en' }, h('div', { lang: 'ar', dir: 'rtl' }, texts))), { leading: 1.375, italic: false })
  assert.deepEqual(type(email({ lang: 'ar' }, h('div', english, texts))), { leading: 1.1, italic: true })
  // A direction alone says nothing of the language.
  assert.deepEqual(type(email({ lang: 'en' }, h('div', { dir: 'rtl' }, texts))), { leading: 1.1, italic: true })
  const meter = h(Meter, { label: 'Raised', value: 1234.5, max: 5000, format: { style: 'decimal' } })
  assert.match(email({ lang: 'en' }, meter), /1,234\.5/)
  assert.match(email({ lang: 'en' }, h('div', { lang: 'de' }, meter)), /1\.234,5/)
})

test('an email in Arabic writes 12, and its `lang` says the language alone', () => {
  const meter = h(Meter, { label: 'Raised', value: 1234.5, max: 5000, format: { style: 'decimal' } })
  const html = email({ lang: 'ar' }, meter)
  assert.match(html, /<html[^>]* lang="ar"/)
  assert.match(html, /1,234\.5/)
  assert.match(email({ lang: 'ar-EG' }, meter), /١٬٢٣٤٫٥/)
  // Where a component says the language of an item again, too.
  assert.match(email({ lang: 'en' }, h(SpecGrid, { columns: 1 }, h('div', { key: 'own', lang: 'ar', dir: 'rtl' }, h(SpecGridItem, { label: 'اسم' }, 'حديقة')))), /<td dir="rtl" lang="ar"/)
  assert.doesNotMatch(html, /-u-nu-/)
})

test('an email in Haitian Creole is written in Haitian French numbers, and says `ht`', () => {
  const html = email({ lang: 'ht' }, h(Meter, { label: 'Raised', value: 1234.5, max: 5000, format: { style: 'decimal' } }))
  assert.match(html, /<html[^>]* lang="ht"/)
  assert.match(html, /1\u202f234,5/)
  assert.doesNotMatch(html, /fr-HT/)
})

test("an email's chevrons and arrows point along its text", () => {
  const more = h(Link, { href: 'https://example.org', kind: 'standalone' }, 'More')
  assert.doesNotMatch(email({ lang: 'en' }, more), /matrix\(-1/)
  assert.match(email({ lang: 'fa' }, more), /matrix\(-1 0 0 1 960 0\)/)
})

test('a phone number keeps its order in right-to-left text', () => {
  const call = { href: 'tel:+18025550142' }
  assert.match(render(h(WebLink, call, '(802) 555-0142')), /<bdi dir="ltr">\(802\) 555-0142<\/bdi>/)
  // Gmail and Outlook drop <bdi>.
  const html = email({ lang: 'ar' }, h(Link, call, '(802) 555-0142'))
  assert.match(html, /<span dir="ltr" style="direction:ltr;unicode-bidi:isolate">\(802\) 555-0142<\/span>/)
  assert.doesNotMatch(html, /<bdi/)
  // Words order themselves, and left-to-right text has nothing to say.
  assert.doesNotMatch(render(h(WebLink, call, 'اتصل بنا')), /<bdi/)
  assert.doesNotMatch(email({ lang: 'en' }, h(Link, call, '(802) 555-0142')), /<bdi|<span dir/)
})

test('headings open their lines in the Arabic script alone', () => {
  const title = h(Text, { type: 'h2' }, 'عنوان')
  const leading = (lang, rule) => {
    const [, size, line] = email({ lang }, title).match(rule)
    return line / size
  }
  // On screen, below the email's width, and in print.
  for (const rule of [/<h2[^>]*font-size:([\d.]+)px;line-height:([\d.]+)px/, /\{font-size:([\d.]+)px!important;line-height:([\d.]+)px/, /font-size:([\d.]+)pt!important;line-height:([\d.]+)pt/]) {
    assert.ok(Math.abs(leading('he', rule) - 1.1) < 0.01)
    assert.ok(Math.abs(leading('ar', rule) - 1.375) < 0.01)
  }
})

test('a quote is upright in a script with no italic', () => {
  const quote = h(Text, { type: 'quote' }, '…')
  assert.match(email({ lang: 'fr' }, quote), /font-style:italic/)
  for (const lang of ['ar', 'he']) assert.doesNotMatch(email({ lang }, quote), /font-style:italic/)
})

test("a Chart's plot may run its own way, and the figure around it keeps the page's", () => {
  const chart = (props) =>
    render(
      h(
        ClientProvider,
        { locale: 'ar' },
        h(Chart, { data: [{ year: '2025', birds: 4 }], categoryKey: 'year', series: [{ key: 'birds', name: 'طيور' }], categoryLabel: 'السنة', caption: 'طيور', tableLabel: 'البيانات', ...props })
      )
    )
  const plot = (html) => html.match(/class="plot" dir="(\w+)"/)[1]
  assert.equal(plot(chart()), 'rtl')
  assert.equal(plot(chart({ dir: 'ltr' })), 'ltr')
  assert.equal(plot(chart({ plotDirection: 'ltr' })), 'ltr')
  assert.doesNotMatch(chart({ plotDirection: 'ltr' }), /^<div[^>]* dir=/)
})

/* ---- The leading of headings ---- */

test('every heading takes its leading from the tokens the language sets', () => {
  const solid = []
  for (const file of stylesheets.filter((name) => name !== 'utils/tokens.css')) {
    postcss.parse(readFileSync(path.join(src, file), 'utf8'), { from: file }).walkDecls('line-height', ({ value, parent, source }) => {
      const size = parent.nodes.find((node) => node.prop === 'font-size')?.value
      if (/--font-lineheight-00?\)/.test(value) || (/leading-display\)/.test(value) && /^var\(--fgd-font-size-(display|h2|itemhead|kicker)/.test(size ?? ''))) {
        solid.push(`${file}:${source.start.line} ${parent.selector} sets ${value}: read --fgd-leading-heading (utils/tokens.css)`)
      }
    })
  }
  // Numerals in the size of an h2: figures, which no script sets taller.
  assert.deepEqual(solid.filter((line) => !/\.type(StatCompact|Readout) /.test(line)), [])
})

test('the web and an email open the headings of the same languages', () => {
  const css = readFileSync(path.join(src, 'utils/tokens.css'), 'utf8')
  const [, open, closed] = css.match(/:lang\(([^()]+)\):not\(:lang\(([^()]+)\)\)/).map((list) => list.split(',').map((range) => range.trim()))
  // As Chromium matches a range: the tag, or its start up to a hyphen.
  const within = (tag, ranges) => ranges.some((range) => tag === range || tag.startsWith(`${range}-`))
  const names = new Intl.DisplayNames('en', { type: 'language', fallback: 'none' })
  const letters = [...'abcdefghijklmnopqrstuvwxyz']
  const pairs = letters.flatMap((first) => letters.map((second) => first + second))
  const languages = [...pairs, ...pairs.flatMap((pair) => letters.map((third) => pair + third))].filter(
    (code) => names.of(code) && Intl.getCanonicalLocales(code)[0] === code
  )
  const off = []
  for (const language of languages) {
    const regions = pairs.map((pair) => `${language}-${pair.toUpperCase()}`)
    const tags = [language, ...regions]
    // A language some country writes in the Arabic script may say so itself.
    if (tags.some((tag) => scriptOf(tag) === 'Arab')) tags.push(`${language}-Arab`)
    for (const tag of tags) if ((scriptOf(tag) === 'Arab') !== (within(tag, open) && !within(tag, closed))) off.push(tag)
  }
  assert.deepEqual(off, [])
  // Dari and Western Punjabi, whose own tags the list keeps beside `fa-AF` and `pa-PK`.
  for (const tag of ['prs', 'pnb']) assert.ok(within(tag, open) && scriptOf(tag) === 'Arab')
  for (const tag of ['sd-Deva', 'ks-Deva', 'ug-Cyrl']) assert.ok(!(within(tag, open) && !within(tag, closed)))
})
