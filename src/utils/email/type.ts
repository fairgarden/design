/*
 * The type roles (§1.5.6, utils/type.module.css) for email: each role's
 * family token, weight, size, leading, tracking, case and features, with the
 * sizes at the email's two viewports (tokens.ts). A role's style is built
 * per mode from the cascade, because two of its parts follow the scope:
 * `--fgd-font-fine` (the serif in light scopes, the UI sans in dark ones
 * [D152]) and the muted weight step [D170, D175].
 */
import type * as React from 'react'

import { fluid, px, type Responsive } from './tokens'

export type TypeRole =
  | 'displayXl'
  | 'display'
  | 'h2'
  | 'itemhead'
  | 'kicker'
  | 'subhead'
  | 'lead'
  | 'quote'
  | 'body'
  | 'bodyUi'
  | 'secondaryName'
  | 'footnote'
  | 'buttonLg'
  | 'button'
  | 'buttonSm'
  | 'fieldLabel'
  | 'label'
  | 'eyebrow'
  | 'caption'
  | 'small'
  | 'data'
  | 'readout'
  | 'stat'
  | 'statCompact'
  | 'marquee'

interface TypeSpec {
  /** The family token: `--fgd-font-display`, `-text`, `-ui`, `-mono`, or `-fine`. */
  family: string
  weight: number
  /** `--type-weight-floor`: the muted step never goes below it. */
  floor: number
  size: Responsive<number>
  /** Unitless leading. */
  leading: number
  /** `letter-spacing`, in em. */
  tracking?: number
  uppercase?: boolean
  italic?: boolean
  /** `--fgd-font-display-settings`. */
  displaySettings?: boolean
  numerals?: 'prose' | 'data'
}

// The size tokens (tokens.css), min → max px.
const sizes = {
  displayXl: fluid(41, 59),
  display: fluid(34, 49),
  h2: fluid(28, 34),
  itemhead: fluid(22, 24),
  kicker: fluid(18, 20),
  subhead: fluid(18, 19),
  lead: fluid(20, 22),
  quote: fluid(24, 32),
  body: fluid(17, 18),
  bodyUi: fluid(16, 17),
  marquee: fluid(22, 26),
  buttonLg: fluid(17, 17),
  button: fluid(14, 15),
  footnote: fluid(15, 15),
  caption: fluid(14, 14),
  eyebrow: fluid(13, 14),
  label: fluid(13, 13),
}

// Open Props' leading and tracking steps, and the system's.
const leading = { display: 1, compact: 1.4, reading: 1.6, '00': 0.95, 0: 1.1, 1: 1.25, 2: 1.375, 3: 1.5 }
const tracking = { '0-5': -0.01, 2: 0.05, 3: 0.075, 4: 0.15 }

const display = '--fgd-font-display'
const text = '--fgd-font-text'
const ui = '--fgd-font-ui'
const mono = '--fgd-font-mono'
const fine = '--fgd-font-fine'

/** utils/type.module.css, role by role. */
export const typeRoles: Record<TypeRole, TypeSpec> = {
  displayXl: { family: display, weight: 700, floor: 100, size: sizes.displayXl, leading: leading.display, tracking: tracking['0-5'], displaySettings: true },
  display: { family: display, weight: 700, floor: 100, size: sizes.display, leading: leading[0], tracking: tracking['0-5'], displaySettings: true },
  h2: { family: display, weight: 700, floor: 100, size: sizes.h2, leading: leading[0], displaySettings: true },
  itemhead: { family: display, weight: 700, floor: 100, size: sizes.itemhead, leading: leading[0], displaySettings: true },
  kicker: { family: display, weight: 700, floor: 100, size: sizes.kicker, leading: leading[0], displaySettings: true },
  subhead: { family: ui, weight: 600, floor: 100, size: sizes.subhead, leading: leading[1] },
  lead: { family: ui, weight: 400, floor: 100, size: sizes.lead, leading: leading[3] },
  quote: { family: display, weight: 500, floor: 100, size: sizes.quote, leading: leading[1], italic: true },
  body: { family: text, weight: 400, floor: 100, size: sizes.body, leading: leading.reading, numerals: 'prose' },
  bodyUi: { family: ui, weight: 400, floor: 100, size: sizes.bodyUi, leading: leading[3] },
  secondaryName: { family: fine, weight: 400, floor: 100, size: sizes.bodyUi, leading: leading[2], italic: true },
  footnote: { family: fine, weight: 400, floor: 400, size: sizes.footnote, leading: leading[3], numerals: 'prose' },
  buttonLg: { family: ui, weight: 700, floor: 400, size: sizes.buttonLg, leading: leading.display },
  button: { family: ui, weight: 700, floor: 400, size: sizes.button, leading: leading.display },
  buttonSm: { family: ui, weight: 700, floor: 400, size: sizes.label, leading: leading.display },
  fieldLabel: { family: ui, weight: 600, floor: 400, size: sizes.button, leading: leading[1] },
  label: { family: ui, weight: 600, floor: 400, size: sizes.label, leading: leading[1], tracking: tracking[3], uppercase: true },
  eyebrow: { family: ui, weight: 600, floor: 400, size: sizes.eyebrow, leading: leading[1], tracking: tracking[4], uppercase: true },
  caption: { family: ui, weight: 400, floor: 400, size: sizes.caption, leading: leading[2] },
  small: { family: ui, weight: 400, floor: 400, size: sizes.label, leading: leading[2] },
  data: { family: mono, weight: 400, floor: 400, size: sizes.caption, leading: leading.compact, numerals: 'data' },
  readout: { family: mono, weight: 400, floor: 400, size: sizes.h2, leading: leading.display, numerals: 'data' },
  stat: { family: display, weight: 700, floor: 100, size: sizes.displayXl, leading: leading.display, tracking: tracking['0-5'], displaySettings: true, numerals: 'data' },
  statCompact: { family: display, weight: 700, floor: 100, size: sizes.h2, leading: leading.display, displaySettings: true, numerals: 'data' },
  marquee: { family: ui, weight: 800, floor: 100, size: sizes.marquee, leading: leading.display, tracking: tracking[2], uppercase: true },
}

/**
 * The headings, set solid for Latin capitals. Arabic letters reach further
 * above and below the line, so in their script the lines would cross: they
 * take an open leading (tokens.css does the same by `:lang()`).
 */
const headings = new Set<TypeRole>(['displayXl', 'display', 'h2', 'itemhead', 'kicker'])

/** The scripts with no italic: the face drawn for them would be slanted by the client. */
// eslint-disable-next-line design/no-baked-text -- script codes (ISO 15924)
const uprightScripts = new Set(['Arab', 'Hebr'])

/** What a role follows besides its spec: a scope's reader (scope.ts) says the script its language is written in. */
type Written = { script?: string }

/** The role's leading in what the email is written in. */
export function typeLeading(role: TypeRole, written: Written): number {
  return written.script === 'Arab' && headings.has(role) ? leading[2] : typeRoles[role].leading
}

/**
 * A line height in px, floored to the browser's layout unit (1/64 px) as the
 * web's unitless leadings compute; a px value rounded up instead would make
 * a stack of rows (a statement, a record) drift from the web by fractions
 * of a pixel.
 */
export function lineHeightPx(value: number): string {
  return `${Math.floor(value * 64) / 64}px`
}

/** The role's size and line height at one width, in px. */
function metrics(role: TypeRole, width: keyof Responsive<number>, written: Written): React.CSSProperties {
  const size = typeRoles[role].size[width]
  return { fontSize: px(size), lineHeight: lineHeightPx(size * typeLeading(role, written)) }
}

/**
 * The print sizes of the size tokens (utils/print.css), in pt, role by role;
 * the reading leading tightens to the compact one in print.
 */
const printPt: Record<TypeRole, number> = {
  displayXl: 26,
  display: 22,
  h2: 17,
  itemhead: 13,
  kicker: 10.5,
  subhead: 11,
  lead: 12,
  quote: 14,
  body: 10.5,
  bodyUi: 10,
  secondaryName: 10,
  footnote: 8.5,
  buttonLg: 10,
  button: 9,
  buttonSm: 8,
  fieldLabel: 9,
  label: 8,
  eyebrow: 8,
  caption: 8.5,
  small: 8,
  data: 8.5,
  readout: 17,
  stat: 24,
  statCompact: 17,
  marquee: 11,
}

/** A type role's size and line height in print, in pt. */
export function typePrint(role: TypeRole, written: Written = {}): React.CSSProperties {
  const screen = typeLeading(role, written)
  const leading_ = screen === leading.reading ? leading.compact : screen
  const pt = (value: number) => `${Math.round(value * 1000) / 1000}pt`
  return { fontSize: pt(printPt[role]), lineHeight: pt(printPt[role] * leading_) }
}

/**
 * A type role's style, read through one mode's cascade (`read`): its family
 * stack, weight (one step lighter when `muted`, by the scope's
 * `--fgd-muted-weight-step`), the wide size and line height in px (its print
 * sizes in pt when `read` is the print cascade's), tracking, case and
 * features. `typeNarrow` gives the narrow size.
 */
export function typeStyle(role: TypeRole, read: ((property: string) => string) & { mode?: string } & Written, muted = false): React.CSSProperties {
  const spec = typeRoles[role]
  const step = muted ? Number(read('--fgd-muted-weight-step')) : 0
  // The muted ink is too pale for the smallest size at 400; on paper it is black.
  const weight = muted && role === 'small' && read.mode !== 'print' ? 600 : spec.weight
  return {
    fontFamily: read(spec.family),
    fontWeight: Math.max(spec.floor, weight - step),
    // Read through the print cascade, the role takes its print sizes.
    ...(read.mode === 'print' ? typePrint(role, read) : metrics(role, 'wide', read)),
    letterSpacing: spec.tracking ? `${spec.tracking}em` : '0',
    ...(spec.uppercase ? { textTransform: 'uppercase' } : null),
    ...(spec.italic && !uprightScripts.has(read.script ?? '') ? { fontStyle: 'italic' } : null),
    ...(spec.displaySettings ? { fontVariationSettings: "'SOFT' 0, 'WONK' 0" } : null),
    ...(spec.numerals === 'prose' ? { fontVariantNumeric: 'oldstyle-nums proportional-nums' } : null),
    ...(spec.numerals === 'data' ? { fontVariantNumeric: 'lining-nums tabular-nums' } : null),
  }
}

/** A type role's size and line height below the email's width, read in the same scope, or none where they don't change. */
export function typeNarrow(role: TypeRole, read: Written): React.CSSProperties | undefined {
  const { size } = typeRoles[role]
  return size.wide === size.narrow ? undefined : metrics(role, 'narrow', read)
}

/** The role's size at the wide width, in px (for geometry that follows it). */
export function typeSize(role: TypeRole): Responsive<number> {
  return typeRoles[role].size
}
