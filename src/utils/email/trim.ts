/*
 * The inline declarations an email can leave out, dropped from the tree
 * Email has expanded, before it renders. Each element's light style is
 * inlined whole (styles.ts), so the same values repeat down the tree: the
 * text's family and ink on every paragraph, tracking 0, weight 400. Here a
 * declaration is dropped where the element computes the same value without
 * it, in every client:
 *
 * - it repeats the value the element inherits from an ancestor in the same
 *   table cell (Outlook on Windows doesn't carry text styles into a nested
 *   table, so an ancestor across a table doesn't count). The face is the
 *   exception: Email's head sets every cell and caption in the UI face
 *   (`cellFont`), so text in that face leaves it out at the start of a cell
 *   too, where the ancestors it inherits from through the tables, in a
 *   client that drops the head, are in that face as well;
 * - or it is the property's initial value (tracking 0, weight 400, upright,
 *   no case change) and no ancestor sets the property at all.
 *
 * A declaration stays where a head rule may change the inherited value (a
 * dark or print rule on the ancestor, `ruled`), where the element has a
 * default of its own (a heading's size and weight, React Email Text's
 * 14/24 px, a link's ink), for an ink inside a link, which clients paint in
 * their own link color, and for a size or leading relative to the element's
 * own font size. Text alignment always stays: React Email's tables are
 * `align="center"`, which some clients pass on to the text.
 *
 * A table cell or caption leaves out its own face the same way, where it
 * repeats the head's.
 *
 * The webfont's own variation settings (Fraunces' SOFT and WONK axes) go to
 * the head as one shared class: only a client that reads the head loads the
 * webfont.
 */
import * as React from 'react'
import { Button, Column, Container, Heading, Hr, Img, Link, Row, Section, Text } from 'react-email'

import { Paragraph } from './paragraph'
import type { StyleRegistry } from './styles'

type Style = Record<string, unknown>
type AnyProps = Record<string, unknown> & { children?: React.ReactNode; style?: Style; className?: string }

/** A length that doesn't depend on the element's own font size. */
const absolute = (value: string) => !/\d(%|em|ex|ch|cap|ic|lh)$/.test(value)

/** The inherited properties a declaration may be dropped for, and the values it may be dropped with. */
const inherited: Record<string, (value: string) => boolean> = {
  color: () => true,
  fontFamily: () => true,
  fontSize: absolute,
  fontStyle: () => true,
  fontVariantNumeric: () => true,
  fontWeight: () => true,
  letterSpacing: absolute,
  lineHeight: absolute,
  overflowWrap: () => true,
  textTransform: () => true,
  textWrap: () => true,
}

/** Initial values, which an element has when nothing above sets the property. */
const initial: Record<string, readonly string[]> = {
  letterSpacing: ['0', '0px', 'normal'],
  fontWeight: ['400', 'normal'],
  fontStyle: ['normal'],
  textTransform: ['none'],
}

/** Declarations only a client that loads the webfont acts on. */
const headOnly = new Set(['fontVariationSettings'])

/** The inherited properties an element's own defaults set (the browser's, or React Email's). */
const elementDefaults: Record<string, readonly string[]> = {
  a: ['color'],
  h1: ['fontSize', 'fontWeight'],
  h2: ['fontSize', 'fontWeight'],
  h3: ['fontSize', 'fontWeight'],
  h4: ['fontSize', 'fontWeight'],
  h5: ['fontSize', 'fontWeight'],
  h6: ['fontSize', 'fontWeight'],
  b: ['fontWeight'],
  strong: ['fontWeight'],
  i: ['fontStyle'],
  em: ['fontStyle'],
  cite: ['fontStyle'],
  address: ['fontStyle'],
  small: ['fontSize'],
  sub: ['fontSize'],
  sup: ['fontSize'],
  code: ['fontFamily', 'fontSize'],
  kbd: ['fontFamily', 'fontSize'],
  samp: ['fontFamily', 'fontSize'],
  pre: ['fontFamily', 'fontSize'],
}

/** The elements whose own declarations may be dropped: text and its boxes, never a table's parts. */
const trimmable = new Set([
  'p', 'span', 'div', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'time', 'figure', 'figcaption',
  'blockquote', 'aside', 'small', 'strong', 'b', 'em', 'i', 'cite', 'abbr', 'address', 'dl', 'dt', 'dd',
])

/** The table parts the head sets in its face (`cellFont`): of their own declarations, only a face that repeats it may go. */
const cells = new Set(['td', 'th', 'caption'])

/** The parts of a table: an ancestor's text styles don't reach past them in Outlook on Windows. */
const tableParts = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr'])

/** React's string for a style value: px on a number, except where the property is unitless. */
function text(property: string, value: unknown): string {
  if (typeof value !== 'number') return String(value)
  return value === 0 || property === 'lineHeight' || property === 'fontWeight' ? String(value) : `${value}px`
}

interface Inherited {
  /** The value an ancestor in the cell sets, or none where it is a default of the element's own. */
  value?: string
  /** Whether a head rule on that ancestor, or one between, may change it. */
  ruled: boolean
}

interface Context {
  /** What an element inherits from its ancestors in the same table cell. */
  cell: ReadonlyMap<string, Inherited>
  /** The properties an ancestor anywhere above sets to other than their initial value, inline or in the head. */
  above: ReadonlySet<string>
  /** Inside a link. */
  link: boolean
  /** The face the element inherits through the tables, where no head rule sets each cell's (none where not known). */
  font?: string
  /** The face the head sets every table cell and caption in. */
  cellFont?: string
}

interface Box {
  style?: Style
  ruled: Set<string>
  /** A table part: its styles don't count as the cell's. */
  table?: boolean
  link?: boolean
  /** Inherited properties the element sets by default, at values not known here. */
  defaults?: readonly string[]
}

/** The context inside `box`. */
function enter(context: Context, box: Box): Context {
  // A table's cells and caption start afresh, in the head's face.
  const cell = new Map<string, Inherited>(
    box.table ? (context.cellFont != null ? [['fontFamily', { value: context.cellFont, ruled: false }]] : []) : context.cell
  )
  const above = new Set(context.above)
  let font = context.font
  for (const property of box.defaults ?? []) {
    above.add(property)
    if (property === 'fontFamily') font = undefined
    if (!box.table) cell.set(property, { ruled: true })
  }
  for (const [property, raw] of Object.entries(box.style ?? {})) {
    if (raw == null || raw === '') continue
    const value = text(property, raw)
    if (!initial[property]?.includes(value)) above.add(property)
    if (property === 'fontFamily') font = value
    if (!box.table && property in inherited) cell.set(property, { value, ruled: box.ruled.has(property) })
  }
  for (const property of box.ruled) {
    above.add(property)
    if (!box.table) cell.set(property, { value: cell.get(property)?.value, ruled: true })
  }
  return { ...context, cell, above, font, link: context.link || Boolean(box.link) }
}

/** Whether the element computes the same `property` without its declaration. */
function droppable(property: string, raw: unknown, context: Context, defaults: ReadonlySet<string>): boolean {
  const accepts = inherited[property]
  if (raw == null || accepts == null || defaults.has(property)) return false
  if (context.link && property === 'color') return false
  const value = text(property, raw)
  const entry = context.cell.get(property)
  // The face also has to be the one a client without the head's cell rule inherits through the tables.
  if (entry != null && !entry.ruled && entry.value === value && accepts(value) && (property !== 'fontFamily' || context.font === value)) return true
  return initial[property]?.includes(value) === true && !context.above.has(property)
}

/** `style` without the declarations the element computes the same without. */
function trimmed(style: Style, context: Context, defaults: ReadonlySet<string>): Style {
  return Object.fromEntries(Object.entries(style).filter(([property, raw]) => !droppable(property, raw, context, defaults)))
}

/** A cell's `style` without its face where the face repeats the one the head gives the cell. */
function trimmedFace(style: Style, context: Context): Style {
  return Object.fromEntries(
    Object.entries(style).filter(([property, raw]) => property !== 'fontFamily' || !droppable(property, raw, context, new Set()))
  )
}

/** `style` without its head-only declarations, and the class that carries them. */
function moveHeadOnly(props: AnyProps, styles: StyleRegistry): { style?: Style; className?: string } {
  const style = props.style
  const moved = Object.entries(style ?? {}).filter(([property, value]) => headOnly.has(property) && value != null && value !== '')
  if (!style || moved.length === 0) return { style, className: props.className }
  const name = styles.addHeadOnly(Object.fromEntries(moved))
  return {
    style: Object.fromEntries(Object.entries(style).filter(([property]) => !headOnly.has(property))),
    className: [props.className, name].filter(Boolean).join(' '),
  }
}

function only(style: Style | undefined, keep: (property: string) => boolean): Style {
  return Object.fromEntries(Object.entries(style ?? {}).filter(([property]) => keep(property)))
}

function trimElement(child: React.ReactNode, context: Context, styles: StyleRegistry): React.ReactNode {
  if (!React.isValidElement<AnyProps>(child)) return child
  const { type, props } = child
  if (type === React.Fragment) return React.cloneElement(child, undefined, trimNode(props.children, context, styles))
  if (props.dangerouslySetInnerHTML != null || type === Img || type === Hr) return child

  const { style: own, className } = moveHeadOnly(props, styles)
  const ruled = styles.ruled(className)
  const children = (inside: Context) => trimNode(props.children, inside, styles)
  const clone = (style: Style | undefined, inside: Context) =>
    React.cloneElement(
      child,
      { style: style && Object.keys(style).length > 0 ? style : undefined, className } as Partial<AnyProps>,
      ...(props.children === undefined ? [] : [children(inside)])
    )

  if (type === Section || type === Container) {
    // The table takes the style but its padding, which is the cell's.
    const table = enter(context, { style: only(own, (property) => !property.startsWith('padding')), ruled, table: true })
    const cell = enter(table, { style: only(own, (property) => property.startsWith('padding')), ruled: styles.ruled(props.tdClassName) })
    return clone(own, cell)
  }
  if (type === Row) return clone(own, enter(context, { style: own, ruled, table: true }))
  if (type === Column) return clone(own && trimmedFace(own, context), enter(context, { style: own, ruled }))
  if (type === Button) {
    // The link, then the span React Email puts the label in (line height 120%).
    const link = enter(context, { style: { lineHeight: '100%', ...own }, ruled, link: true })
    return clone(own, enter(link, { style: { lineHeight: '120%' }, ruled: new Set() }))
  }

  let tag: string
  let ownDefaults: readonly string[] = []
  let shown: Style = {}
  if (type === Paragraph || type === Text) {
    tag = 'p'
    ownDefaults = ['fontSize', 'lineHeight']
    shown = { fontSize: '14px', lineHeight: '24px' }
  } else if (type === Link) {
    tag = 'a'
    shown = { color: '#067df7' }
  } else if (type === Heading) {
    tag = typeof props.as === 'string' ? props.as : 'h1'
  } else if (typeof type === 'string') {
    tag = type
  } else {
    // A component Email didn't expand: left whole.
    return child
  }
  if (tag === 'svg') return own === props.style ? child : clone(own, context)

  const defaults = new Set([...(elementDefaults[tag] ?? []), ...ownDefaults])
  const style = own && trimmable.has(tag) ? trimmed(own, context, defaults) : own && cells.has(tag) ? trimmedFace(own, context) : own
  const inside = enter(context, {
    style: { ...shown, ...own },
    ruled,
    table: tableParts.has(tag),
    link: tag === 'a',
    defaults: (elementDefaults[tag] ?? []).filter((property) => own?.[property] == null),
  })
  return clone(style, inside)
}

function trimNode(node: React.ReactNode, context: Context, styles: StyleRegistry): React.ReactNode {
  const trimmedChildren = React.Children.map(node, (child) => trimElement(child, context, styles))
  return trimmedChildren == null ? null : trimmedChildren.length === 1 ? trimmedChildren[0] : trimmedChildren
}

/**
 * `node`, an expanded email, without the inline declarations its elements
 * compute the same without, and with the webfont's settings in the head.
 * `styles` is the registry the email's rules are in; `cellFont` the face the
 * head sets every table cell and caption in (`td,th,caption{font-family:…}`).
 */
export function trimStyles(node: React.ReactNode, styles: StyleRegistry, cellFont?: string): React.ReactNode {
  return trimNode(node, { cell: new Map(), above: new Set(), link: false, cellFont }, styles)
}
