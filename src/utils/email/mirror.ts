/*
 * A right-to-left email. No logical property is safe in an email
 * (`margin-inline-start`, `text-align: start`: Outlook on Windows and others
 * drop them), so the components write the physical ones, left to right, and
 * a right-to-left Email turns every one of them round after it has expanded
 * its children: the inline styles and `align` attributes here (`mirrorTree`),
 * and the head's rules as they are registered (`mirrorStyle`, styles.ts).
 * Write `left` for the start, in a component and in an email of your own.
 *
 * The nearest `dir` decides, as it does on the web. In a right-to-left email
 * an element with `dir="ltr"` is left as written with all it holds, such as
 * a line of code or an English passage; in a left-to-right one, an element
 * with `dir="rtl"` mirrors with all it holds. The scope of what is inside
 * turns with it (`turnedScope`, scope.ts), so its head rules and drawings
 * follow: what a style can't turn, an arrow's path, reads the scope
 * (glyph.tsx).
 */
import * as React from 'react'
import { Button, Column, Heading, Img, Link, Text } from 'react-email'

import type { Direction } from '../direction'
import { Paragraph } from './paragraph'

type Style = Record<string, unknown>

/** The properties and shorthands whose four values run top, right, bottom, left. */
const sides = new Set(['margin', 'padding', 'inset', 'borderWidth', 'borderStyle', 'borderColor'])

/** The properties whose value may name a side. */
const keywords = new Set(['textAlign', 'float', 'clear', 'objectPosition', 'backgroundPosition', 'transformOrigin'])

const swapSide = (text: string) => text.replace(/left|right/g, (side) => (side === 'left' ? 'right' : 'left'))

/** `borderTopLeftRadius` for `borderTopRightRadius`, `left` for `right`. */
const swapProperty = (property: string) =>
  property === 'left' || property === 'right'
    ? swapSide(property)
    : // eslint-disable-next-line design/no-baked-text -- parts of a style property's name
      property.replace(/Left|Right/, (side) => (side === 'Left' ? 'Right' : 'Left'))

/** A value's parts at its top level: the spaces inside `calc()` don't divide it. */
function parts(value: string): string[] {
  return value.trim().match(/(?:[^\s(]+|\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))+/g) ?? []
}

function mirrorValue(property: string, value: unknown): unknown {
  if (typeof value !== 'string') return value
  if (keywords.has(property)) return swapSide(value)
  if (sides.has(property)) {
    const [top, right, bottom, left, ...rest] = parts(value)
    return left === undefined || rest.length > 0 ? value : [top, left, bottom, right].join(' ')
  }
  if (property === 'borderRadius' && !value.includes('/')) {
    // Clockwise from the top left; a missing one takes the corner across from it.
    const corners = parts(value)
    if (corners.length < 2 || corners.length > 4) return value
    const [topLeft, topRight, bottomRight = topLeft, bottomLeft = topRight] = corners
    return [topRight, topLeft, bottomLeft, bottomRight].join(' ')
  }
  return value
}

/** `style` with its left and right exchanged. */
export function mirrorStyle<S extends object | undefined>(style: S): S {
  if (!style) return style
  return Object.fromEntries(
    Object.entries(style as Style).map(([property, value]) => [swapProperty(property), mirrorValue(property, value)])
  ) as S
}

type AnyProps = Record<string, unknown> & { children?: React.ReactNode; style?: Style; align?: unknown; dir?: unknown }

/** Elements in a line of text, which have no alignment of their own. */
const inline = new Set<unknown>([
  'a', 'abbr', 'b', 'bdi', 'br', 'cite', 'code', 'em', 'i', 'img', 'kbd', 'small', 'span', 'strong', 'sub', 'sup', 'svg', 'time',
  Button, Img, Link,
])

/** Elements whose `align` aligns the text in them. A table's, or an image's, places the thing itself. */
const alignsText = new Set<unknown>([
  'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr',
  Column, Heading, Paragraph, Text,
])

/** The text alignment an element sets, as it is written: its style's, or its `align`. */
function alignment({ type, props }: React.ReactElement<AnyProps>): unknown {
  return props.style?.textAlign ?? (type === 'center' ? type : alignsText.has(type) ? props.align : undefined)
}

/**
 * What an element says where it turns the direction of the text around it:
 * its direction, for the clients that drop `dir`, and the alignment it
 * inherits, on its own side. An email's `left` is a side, not a start: a
 * passage would keep the one of the text around it.
 */
function turned(dir: Direction, align: unknown): Style {
  return { direction: dir, ...(align === 'left' || align === 'right' ? { textAlign: dir === 'rtl' ? swapSide(align) : align } : null) }
}

/**
 * `node`, an expanded email or a part of one in `dir`, with the left and
 * right of every style and `align` exchanged where its text runs right to
 * left. `inherited`: the text alignment around it, as it was written.
 */
export function mirrorTree(node: React.ReactNode, dir: Direction, inherited?: unknown): React.ReactNode {
  const mirrored = React.Children.map(node, (child) => {
    if (!React.isValidElement<AnyProps>(child)) return child
    const { style: written, align, children } = child.props
    const own = child.props.dir === 'ltr' || child.props.dir === 'rtl' ? child.props.dir : dir
    const turns = own !== dir && !inline.has(child.type)
    const style = own === 'rtl' ? mirrorStyle(written) : written
    const set = alignment(child)
    return React.cloneElement(
      child,
      {
        ...(turns ? { style: { ...turned(own, set == null ? inherited : undefined), ...style } } : style !== written ? { style } : null),
        ...(own === 'rtl' && (align === 'left' || align === 'right') ? { align: swapSide(align) } : null),
      } as Partial<AnyProps>,
      ...(children == null || typeof children === 'string' || typeof children === 'number'
        ? []
        : [mirrorTree(children, own, set ?? inherited)])
    )
  })
  return mirrored == null ? null : mirrored.length === 1 ? mirrored[0] : mirrored
}
