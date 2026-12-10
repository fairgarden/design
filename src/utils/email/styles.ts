/*
 * How an email component's styles reach every client. Each element's
 * light-mode style is inlined: it is all most clients read (Gmail's apps,
 * Outlook on Windows), and the default where the rest are not supported.
 * What an inline style can't say goes in the email's <head> as rules on a
 * class of the element's own (`fg` and a hash of its rules), every
 * declaration `!important` so it beats the inline style:
 *
 * - `base`: the hover rules, and the sizes below the email's width (the
 *   narrow media query);
 * - `dark`: the dark-mode values (the OS color-scheme query, which Apple
 *   Mail, iOS Mail, Outlook for Mac and others honor), and the dark hover;
 * - `outlook`: the same dark colors under Outlook.com's dark-mode markers
 *   (`[data-ogsc]` for text, `[data-ogsb]` for fills and edges);
 * - `print`: the print values, last, so a dark-mode client prints light:
 *   black and white by default (the print remap, utils/print.css, with no
 *   fill printed: the web's print with backgrounds off), and the light
 *   colors with their fills under `html[data-print="color"]`, so one
 *   attribute on the html element switches a rendered email to color.
 *
 * Three sheets, so a client that drops a whole <style> on a rule it doesn't
 * understand (Gmail and the attribute selectors) keeps the others. Only the
 * values that differ from the inline ones are written.
 */
import type * as React from 'react'

import { NARROW_MEDIA } from './tokens'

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
  /** In print: the properties that differ from `light`, and every one `dark` sets, are written. */
  print?: Style
}

export interface StyleSheets {
  base: string
  dark: string
  outlook: string
  print: string
}

const DARK_MEDIA = '(prefers-color-scheme: dark)'

function kebab(property: string): string {
  return property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

function declarations(style: Style | undefined): string {
  if (!style) return ''
  return Object.entries(style)
    .filter(([, value]) => value != null && value !== '')
    .map(([property, value]) => `${kebab(property)}:${value} !important`)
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

/** FNV-1a, base 36: a short, stable class name for a set of rules. */
function hash(text: string): string {
  let value = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    value ^= text.charCodeAt(index)
    value = Math.imul(value, 0x01000193)
  }
  return (value >>> 0).toString(36)
}

/** The rules of the elements in one email, by sheet, each class written once. */
export class StyleRegistry {
  private readonly sheets = {
    base: new Map<string, string>(),
    dark: new Map<string, string>(),
    outlook: new Map<string, string>(),
    print: new Map<string, string>(),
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

  /** The color print values: the mono ones with the light inks, edges and fills back. */
  private printedInColor(part: PartStyle, mono: Style | undefined): Style | undefined {
    if (!mono) return undefined
    const entries = Object.entries(mono).map(([key, value]) =>
      colorProperties.has(key) ? [key, part.light[key as keyof Style] ?? value] : [key, value]
    )
    const changes = entries.filter(([key, value]) => mono[key as keyof Style] !== value)
    return changes.length > 0 ? (Object.fromEntries(changes) as Style) : undefined
  }

  /** Adds an element's rules; returns its class name, or none when the inline style says everything. */
  add(part: PartStyle): string | undefined {
    const dark = changed(part.light, part.dark)
    const darkHover = part.hover ? changed(part.hover, part.darkHover) : undefined
    const hover = declarations(part.hover)
    const narrow = declarations(part.narrow)
    const darkRule = declarations(dark)
    const darkHoverRule = declarations(darkHover)
    const ogsc = declarations(pick(dark, textColor))
    const ogsb = declarations(pick(dark, fillColor))
    const mono = this.printed(part, dark)
    const printRule = declarations(mono)
    const colorRule = declarations(this.printedInColor(part, mono))
    if (!hover && !narrow && !darkRule && !darkHoverRule && !printRule) return undefined

    const name = `fg${hash([hover, narrow, darkRule, darkHoverRule, printRule, colorRule].join('|'))}`
    const base = [
      hover ? `.${name}:hover{${hover}}` : '',
      narrow ? `@media ${NARROW_MEDIA}{.${name}{${narrow}}}` : '',
    ].join('')
    const darkSheet =
      darkRule || darkHoverRule
        ? `@media ${DARK_MEDIA}{${darkRule ? `.${name}{${darkRule}}` : ''}${darkHoverRule ? `.${name}:hover{${darkHoverRule}}` : ''}}`
        : ''
    const outlook = [ogsc ? `[data-ogsc] .${name}{${ogsc}}` : '', ogsb ? `[data-ogsb] .${name}{${ogsb}}` : ''].join('')
    if (base) this.sheets.base.set(name, base)
    if (darkSheet) this.sheets.dark.set(name, darkSheet)
    if (outlook) this.sheets.outlook.set(name, outlook)
    if (printRule) {
      const color = colorRule ? `html[data-print="color"] .${name}{${colorRule}}` : ''
      this.sheets.print.set(name, `@media print{.${name}{${printRule}}${color}}`)
    }
    return name
  }

  /** Adds rules written out (the email's own, such as the body's), under `key`. */
  addRaw(sheet: keyof StyleSheets, key: string, css: string) {
    this.sheets[sheet].set(key, css)
  }

  css(): StyleSheets {
    return {
      base: [...this.sheets.base.values()].join('\n'),
      dark: [...this.sheets.dark.values()].join('\n'),
      outlook: [...this.sheets.outlook.values()].join('\n'),
      print: [...this.sheets.print.values()].join('\n'),
    }
  }
}
