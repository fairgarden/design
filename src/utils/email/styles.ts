/*
 * How an email component's styles reach every client. Each element's
 * light-mode style is inlined: it is all most clients read (Gmail's apps,
 * Outlook on Windows), and the default where the rest are not supported.
 * What an inline style can't say goes in the email's <head> as rules on a
 * class of the element's own (`fg` and a hash of its rules), every
 * declaration `!important` so it beats the inline style:
 *
 * - `base`: the hover rules, and the sizes below the email's width (the
 *   narrow media query) and below 360 px (the stack guard's);
 * - `dark`: the dark-mode values (the OS color-scheme query, which Apple
 *   Mail, iOS Mail, Outlook for Mac and others honor), and the dark hover;
 * - `outlook`: the same dark colors under Outlook.com's dark-mode markers
 *   (`[data-ogsc]` for text, `[data-ogsb]` for fills and edges);
 * - `print`: the print values, after the dark ones, so a dark-mode client
 *   prints light, in the email's print mode: black and white (`mono`, the
 *   print remap, utils/print.css, with no fill printed: the web's print
 *   with backgrounds off), or the light colors with their fills (`color`).
 *
 * Separate sheets, so a client that drops a whole <style> on a rule it
 * doesn't understand (Gmail and the attribute selectors) keeps the others,
 * each in chunks under Gmail's limit on one <style> (`chunk`), a media
 * query written once around the rules in it. Only the values that differ
 * from the inline ones are written. Email then drops the inline values an
 * element inherits anyway (trim.ts), and reads `ruled` to keep those a head
 * rule changes.
 */
import type * as React from 'react'

import { mirrorStyle } from './mirror'
import type { PrintMode } from './scope'
import { GUARD_MEDIA, NARROW_MEDIA } from './tokens'

export type Style = React.CSSProperties

/** One element's styles, by condition. */
export interface PartStyle {
  /** Inline: the light-mode style every client paints. */
  light: Style
  /** The dark-mode style: the properties whose value differs from `light` are written. */
  dark?: Style
  /** On hover, in light mode. */
  hover?: Style
  /** On hover, in dark mode: the properties that differ from `hover` are written. */
  darkHover?: Style
  /** Below the email's width. */
  narrow?: Style
  /** Below 360 px, the stack guard: properties `narrow` doesn't set on the element. */
  guard?: Style
  /** In print: the properties that differ from `light`, and every one `dark` sets, are written. */
  print?: Style
}

/** Each sheet's rules, in chunks of at most `STYLE_LIMIT` characters: one <style> each. */
export interface StyleSheets {
  base: string[]
  dark: string[]
  outlook: string[]
  print: string[]
}

/**
 * The characters one <style> may hold: Gmail drops a <style> longer than
 * 8,192 (as Email on Acid reports), so a sheet is written in chunks under
 * it, a little short for the newlines.
 */
export const STYLE_LIMIT = 8000

/** The media a rule is written under: the narrow layout, the stack guard, the dark scheme, print. */
export const MEDIA = { narrow: NARROW_MEDIA, guard: GUARD_MEDIA, dark: '(prefers-color-scheme: dark)', print: 'print' } as const
export type Media = keyof typeof MEDIA

/** One rule of a sheet, without its media query: rules under the same one share it. */
interface Rule {
  media: Media | null
  css: string
}

/**
 * `rules`, in order and whole, in chunks of at most `limit` characters, each
 * run of rules under one media query inside one `@media` block; a longer
 * rule is a chunk of its own. A plain string is a rule under no query.
 */
export function chunk(rules: readonly (Rule | string)[], limit = STYLE_LIMIT): string[] {
  const chunks: string[] = []
  let current = ''
  let open: Media | null = null
  const close = () => {
    if (current) chunks.push(open ? `${current}}` : current)
    current = ''
    open = null
  }
  for (const item of rules) {
    const rule = typeof item === 'string' ? { media: null, css: item } : item
    if (!rule.css) continue
    const opening = rule.media !== open ? `${open ? '}' : ''}${rule.media ? `@media ${MEDIA[rule.media]}{` : ''}` : ''
    if (current && current.length + opening.length + rule.css.length + (rule.media ? 1 : 0) > limit) close()
    current += rule.media !== open ? `${open ? '}' : ''}${rule.media ? `@media ${MEDIA[rule.media]}{` : ''}` : ''
    current += rule.css
    open = rule.media
  }
  close()
  return chunks
}

function kebab(property: string): string {
  return property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function declarations(style: Style | undefined): string {
  if (!style) return ''
  return Object.entries(style)
    .filter(([, value]) => value != null && value !== '')
    .map(([property, value]) => `${kebab(property)}:${value}!important`)
    .join(';')
}

/** The properties of `next` whose value differs from `base`. */
function changed(base: Style, next: Style | undefined): Style | undefined {
  if (!next) return undefined
  const entries = Object.entries(next).filter(
    ([property, value]) => value != null && base[property as keyof Style] !== value
  )
  return entries.length > 0 ? (Object.fromEntries(entries) as Style) : undefined
}

const textColor = new Set(['color', 'textDecorationColor'])
/** What color print takes back from the light style. */
const colorProperties = new Set([
  'color',
  'textDecorationColor',
  'backgroundColor',
  'borderColor',
  'borderTopColor',
  'borderBottomColor',
  'borderLeftColor',
  'borderRightColor',
  'outlineColor',
  'fill',
  'stroke',
])
const fillColor = new Set(['backgroundColor', 'borderColor', 'borderTopColor', 'borderBottomColor', 'borderLeftColor', 'borderRightColor'])

function pick(style: Style | undefined, keys: Set<string>): Style | undefined {
  if (!style) return undefined
  const entries = Object.entries(style).filter(([property]) => keys.has(property))
  return entries.length > 0 ? (Object.fromEntries(entries) as Style) : undefined
}

/**
 * `rules` with the rules that declare the same under the same media written
 * once, their selectors joined, where the first of them was. No element
 * carries two classes that set one property under one media, so the order
 * that moves decides nothing.
 */
function merge(rules: readonly Rule[]): Rule[] {
  const merged = new Map<string, { media: Media | null; selectors: string[]; body: string }>()
  for (const rule of rules) {
    const open = rule.css.indexOf('{')
    const selectors = rule.css.slice(0, open)
    const body = rule.css.slice(open)
    const key = `${rule.media ?? ''}${body}`
    const entry = merged.get(key)
    if (entry) entry.selectors.push(selectors)
    else merged.set(key, { media: rule.media, selectors: [selectors], body })
  }
  return [...merged.values()].map(({ media, selectors, body }) => ({ media, css: `${selectors.join(',')}${body}` }))
}

/** FNV-1a, base 36: a short, stable class name for a set of rules. */
function hash(text: string): string {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193)
  }
  return (value >>> 0).toString(36)
}

/** `rule` as one rule per declaration, under the same selectors and media. */
function split(rule: Rule): Rule[] {
  const open = rule.css.indexOf('{')
  const selectors = rule.css.slice(0, open)
  return rule.css
    .slice(open + 1, -1)
    .split(';')
    .filter(Boolean)
    .map((declaration) => ({ media: rule.media, css: `${selectors}{${declaration}}` }))
}

const length = (rules: readonly Rule[]) => rules.reduce((sum, rule) => sum + rule.css.length, 0)

/**
 * `rules` merged (`merge`) whole, or one rule per declaration where that is
 * shorter: in the print sheet many classes share a declaration (the black
 * ink, the print sizes) but few share all of them.
 */
function compact(rules: readonly Rule[]): Rule[] {
  const whole = merge(rules)
  const declarations = merge(rules.flatMap(split))
  return length(declarations) < length(whole) ? declarations : whole
}

/** The rules of the elements in one email, by sheet, each class written once. */
export class StyleRegistry {
  private readonly sheets: Record<keyof StyleSheets, Map<string, Rule[]>>

  /** The properties each class's rules set, in any sheet (`ruled`). */
  private readonly properties: Map<string, Set<string>>

  private record(name: string, ...styles: (Style | undefined)[]) {
    const set = this.properties.get(name) ?? new Set<string>()
    for (const style of styles) for (const [property, value] of Object.entries(style ?? {})) if (value != null && value !== '') set.add(property)
    this.properties.set(name, set)
  }

  /** The properties the head's rules set on an element with `className`, under any condition. */
  ruled(className: unknown): Set<string> {
    const set = new Set<string>()
    if (typeof className !== 'string') return set
    for (const name of className.split(/\s+/)) for (const property of this.properties.get(name) ?? []) set.add(property)
    return set
  }

  /**
   * `print`: the print mode whose rules the email carries; `rtl`: whether it
   * mirrors every style it is given (mirror.ts); `email`: the registry whose
   * sheets it writes to (`turned`).
   */
  constructor(
    private readonly print: PrintMode = 'mono',
    private readonly rtl = false,
    email?: StyleRegistry
  ) {
    this.sheets = email?.sheets ?? { base: new Map(), dark: new Map(), outlook: new Map(), print: new Map() }
    this.properties = email?.properties ?? new Map()
  }

  /** The registry for a part of the email that runs the other way: the same sheets, its own side for each style. */
  turned(rtl: boolean): StyleRegistry {
    return rtl === this.rtl ? this : new StyleRegistry(this.print, rtl, this)
  }

  /** Every style of a part, in the direction of the text it is in. */
  private directed<Styles extends object>(styles: Styles): Styles {
    if (!this.rtl) return styles
    return Object.fromEntries(Object.entries(styles).map(([condition, style]) => [condition, mirrorStyle(style as Style | undefined)])) as Styles
  }

  /** The mono print values: those that differ from `light`, and every property `dark` sets; no fill prints. */
  private printed(part: PartStyle, dark: Style | undefined): Style | undefined {
    const keys = new Set([...Object.keys(part.print ?? {}), ...Object.keys(dark ?? {})])
    const entries: [string, unknown][] = []
    for (const key of keys) {
      const name = key as keyof Style
      let value = part.print?.[name] ?? part.light[name]
      if (value == null) continue
      if (name === 'backgroundColor') value = '#ffffff'
      if (value !== part.light[name] || (dark && name in dark)) entries.push([key, value])
    }
    return entries.length > 0 ? (Object.fromEntries(entries) as Style) : undefined
  }

  /**
   * The color print values: the mono ones with the light inks, edges and
   * fills back, and the photos in color (print's grayscale filter left out);
   * those that differ from `light`, and every property `dark` sets.
   */
  private printedInColor(part: PartStyle, dark: Style | undefined, mono: Style | undefined): Style | undefined {
    if (!mono) return undefined
    const entries = Object.entries(mono)
      .map(([key, value]) => {
        const light = part.light[key as keyof Style]
        if (key === 'filter') return [key, light] as const
        return [key, colorProperties.has(key) ? (light ?? value) : value] as const
      })
      .filter(([key, value]) => value != null && (value !== part.light[key as keyof Style] || (dark && key in dark)))
    return entries.length > 0 ? (Object.fromEntries(entries) as Style) : undefined
  }

  /** Adds an element's rules; returns its class name, or none when the inline style says everything. */
  add(given: PartStyle): string | undefined {
    const part = this.directed(given)
    const dark = changed(part.light, part.dark)
    const darkHover = part.hover ? changed(part.hover, part.darkHover) : undefined
    const hover = declarations(part.hover)
    const narrow = declarations(part.narrow)
    const guard = declarations(part.guard)
    const darkRule = declarations(dark)
    const darkHoverRule = declarations(darkHover)
    const ogsc = declarations(pick(dark, textColor))
    const ogsb = declarations(pick(dark, fillColor))
    const mono = this.printed(part, dark)
    const print = this.print === 'color' ? this.printedInColor(part, dark, mono) : mono
    const printRule = declarations(print)
    if (!hover && !narrow && !guard && !darkRule && !darkHoverRule && !printRule) return undefined

    const name = `fg${hash([hover, narrow, darkRule, darkHoverRule, printRule, ...(guard ? [guard] : [])].join('|'))}`
    const rules = (...list: (Rule | false)[]) => list.filter((rule): rule is Rule => rule !== false)
    const base = rules(
      hover !== '' && { media: null, css: `.${name}:hover{${hover}}` },
      narrow !== '' && { media: 'narrow', css: `.${name}{${narrow}}` },
      guard !== '' && { media: 'guard', css: `.${name}{${guard}}` }
    )
    const darkSheet = rules(
      darkRule !== '' && { media: 'dark', css: `.${name}{${darkRule}}` },
      darkHoverRule !== '' && { media: 'dark', css: `.${name}:hover{${darkHoverRule}}` }
    )
    const outlook = rules(ogsc !== '' && { media: null, css: `[data-ogsc] .${name}{${ogsc}}` }, ogsb !== '' && { media: null, css: `[data-ogsb] .${name}{${ogsb}}` })
    if (base.length > 0) this.sheets.base.set(name, base)
    if (darkSheet.length > 0) this.sheets.dark.set(name, darkSheet)
    if (outlook.length > 0) this.sheets.outlook.set(name, outlook)
    if (printRule) this.sheets.print.set(name, [{ media: 'print', css: `.${name}{${printRule}}` }])
    this.record(name, part.hover, part.narrow, part.guard, dark, darkHover, print)
    return name
  }

  /**
   * Adds a rule for declarations only a client that reads the head acts on
   * (the webfont's own variation settings: a client that loads the webfont
   * loads it from the head); returns its class name. Written once for every
   * element that shares them, in place of each element's inline copy.
   */
  addHeadOnly(given: Style): string {
    const { style } = this.directed({ style: given })
    const rule = declarations(style)
    const name = `fg${hash(['head', rule].join('|'))}`
    this.sheets.base.set(name, [{ media: null, css: `.${name}{${rule}}` }])
    this.record(name, style)
    return name
  }

  /**
   * Adds the rules of a part that changes while an ancestor is hovered (a
   * label inside a link: text decoration doesn't reach an inline-block
   * inside the link, so it goes on the label itself); returns its class name.
   */
  addHoverWithin(parent: string, given: Style, givenDark?: Style): string {
    const { hover, darkHover } = this.directed({ hover: given, darkHover: givenDark })
    const rule = declarations(hover)
    const darkRule = declarations(changed(hover, darkHover))
    const name = `fg${hash(['within', parent, rule, darkRule].join('|'))}`
    this.sheets.base.set(name, [{ media: null, css: `.${parent}:hover .${name}{${rule}}` }])
    if (darkRule) this.sheets.dark.set(name, [{ media: 'dark', css: `.${parent}:hover .${name}{${darkRule}}` }])
    this.record(name, hover, darkHover)
    return name
  }

  /**
   * Adds a rule written out (as for an element's descendants) under `media`,
   * keyed by `key`. It mustn't set a property that inherits (a color, the
   * type): `ruled` doesn't see it, so trim.ts wouldn't know it changes. Nor
   * may it name a side: it is written as given in right-to-left text too.
   */
  addRaw(sheet: keyof StyleSheets, key: string, css: string, media: Media | null = null) {
    this.sheets[sheet].set(key, [{ media, css }])
  }

  css(): StyleSheets {
    const rules = (sheet: keyof StyleSheets) => compact([...this.sheets[sheet].values()].flat())
    // The hover rules, then the narrow ones: the hover's `:hover` outranks a plain class whatever the order.
    const base = rules('base')
    return {
      base: chunk([...base.filter((rule) => rule.media === null), ...base.filter((rule) => rule.media !== null)]),
      dark: chunk(rules('dark')),
      outlook: chunk(rules('outlook')),
      print: chunk(rules('print')),
    }
  }
}
