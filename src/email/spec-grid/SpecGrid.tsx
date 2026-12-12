import * as React from 'react'
import { Column, Row, Section, markAsElement } from 'react-email'

import type { IconName } from '../../icons/paths'
import { emailScope, expandEmail } from '../../utils/email/expand'
import { Glyph, glyphPx } from '../../utils/email/glyph'
import { Paragraph as Text } from '../../utils/email/paragraph'
import {
  collectingScope,
  componentNode,
  ownAttributes,
  resolve,
  writtenElsewhere,
  type EmailScope,
  type Read,
} from '../../utils/email/scope'
import { borderPx, px, sizePx, spaceMargin } from '../../utils/email/tokens'
import { typeNarrow, typePrint, typeSize, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/** Props for SpecGrid: the color axes, the accessible name, the column count and the items. */
export interface SpecGridProps {
  /** Primary Radix scale: rules, labels, icons and values. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: unused; the sheet carries no accents. Never defaulted. */
  secondary?: RadixScale
  /** Accessible name for the grid, e.g. "At a glance", when no heading labels it. */
  label?: string
  /**
   * Columns at the email's width (email only: an email has no container
   * queries). `2` (default): the web's grid in a 360–768 px container, the
   * email's column or a field in it. `1`: a grid in a container under
   * 360 px, such as one column of a Columns row (it prints 1-up too,
   * where the web's prints 2-up). Either way the cells stack below 480 px.
   */
  columns?: 1 | 2
  id?: string
  /** `SpecGridItem`s. */
  children?: React.ReactNode
}

/** Props for SpecGridItem: the label, an optional icon, the estimate flag and the value. */
export interface SpecGridItemProps {
  /** The caps label (`type-label`); author it in sentence case. */
  label: React.ReactNode
  /**
   * A decorative data icon before the label (Material Symbols Rounded,
   * inline tier). Gmail and Outlook on Windows drop it; the label carries
   * the meaning.
   */
  icon?: IconName
  /** An estimated value: dotted top rule and a leading "≈". Don't write the "≈" yourself. */
  estimated?: boolean
  /**
   * The value, in `type-body-ui` with lining tabular figures. Units sit
   * after a no-break space, metric first: "28–34 cm (11–13 in)". It may
   * hold more than a line: an address, a link.
   */
  children?: React.ReactNode
}

/*
 * Geometry (spec-grid.module.css), in px: the cell's --size-px-3 padding
 * under its --border-size-1 rule, the --size-px-2-5 row gap, the column gap
 * (--fgd-space-margin, 0 in print), and the icon's --size-px-1 gap.
 */
const cellPad = sizePx[3]
const rowGap = sizePx['2-5']
const columnGap = spaceMargin.wide
const iconGap = sizePx[1]

/** The chains of the scopes SpecGrid reads its items in: there an item hands its props up instead of rendering. */
const collecting = new WeakSet<EmailScope['chain']>()

/** An item as its SpecGrid reads it, with the scope it was written in. */
type ReadItem = SpecGridItemProps & { written: EmailScope }

/** A SpecGridItem read by its SpecGrid. Never rendered: an item outside a SpecGrid renders as a grid of one. */
function SpecGridPart(_props: { item: ReadItem }): React.ReactNode {
  throw new Error('@fairgarden/design email: a SpecGridItem renders only inside an <Email>.')
}
markAsElement(SpecGridPart)

function readItems(node: React.ReactNode, items: ReadItem[] = []): ReadItem[] {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode; item?: ReadItem }>(child)) return
    if (child.type === SpecGridPart) items.push(child.props.item!)
    else readItems(child.props.children, items)
  })
  return items
}

/** The light, dark and print readers the grid's parts are painted through. */
interface Readers {
  light: Read
  dark: Read
  print: Read
}

/** One element's light style (inline) and its class: dark, print and narrow. */
function part(scope: EmailScope, readers: Readers, paint: (read: Read) => React.CSSProperties, narrow?: React.CSSProperties) {
  const style = paint(readers.light)
  return { style, className: scope.styles.add({ light: style, dark: paint(readers.dark), print: paint(readers.print), narrow }) }
}

/**
 * The spec grid (§8.3, the signature variant; the §12.7 "At a Glance"
 * sheet) in email: a boxless grid of cells, each topped by a
 * `--border-size-1` `--role-hairline` rule at column width (dotted
 * `--role-rule` on an estimated cell), the rules breaking at the gutter,
 * with a caps label (`type-label` in `--role-muted`, one weight lighter in
 * dark scopes [D170]) over the value (`type-body-ui` in `--primary12`,
 * tabular figures). Colors resolve where the grid sits [D148].
 *
 * It lays its cells out as the web's `spec-grid` container does at the
 * email's widths: 2 columns at 600 px (the column, or a field in it, is a
 * 360–768 px container), a gutter equal to the page margin between them,
 * and 1 column below 480 px (under 360 px). `columns={1}` sets a grid in a
 * narrower container. Outlook on Windows, which reads no media queries,
 * keeps the wide layout. There is no rule after the last row.
 *
 * Unlike the web, the estimate's dots are the client's dotted border
 * (square, not the web's round ones), and the icon is inline SVG, which
 * Gmail and Outlook on Windows drop; a label that wraps runs under its
 * icon. `label` names a `group` (the web's `dl`: an email lays its cells
 * out in tables).
 *
 * In print (spec-grid.module.css) the grid prints 2-up with no gutter (the
 * print margin is 0), its rules and dots black, and cells never split.
 */
export function SpecGrid(props: SpecGridProps) {
  const { primary, secondary, label, columns = 2, id, children } = props
  const scope = emailScope(props)
  const reading = collectingScope(scope)
  collecting.add(reading.chain)
  const items = readItems(expandEmail(children, reading))
  const readersIn = (at: EmailScope) => resolve(at, componentNode(at, { primary, secondary }))
  const readers = readersIn(scope)
  if (items.length === 0) return null

  const rows: (ReadItem | null)[][] = []
  for (let index = 0; index < items.length; index += columns) {
    const slice: (ReadItem | null)[] = items.slice(index, index + columns)
    while (slice.length < columns) slice.push(null)
    rows.push(slice)
  }

  // Below 480 px every cell is a row of its own, --size-px-2-5 below the last; the gutters and fillers go.
  const narrowCell = { display: 'block', width: '100%' }
  const stacked = { first: { ...narrowCell }, next: { ...narrowCell, marginTop: px(rowGap) } }
  const hidden = scope.styles.add({ light: {}, narrow: { display: 'none' } })
  // The gutter is --fgd-space-margin, 0 in print; a row of cells never splits across pages.
  const gutter = scope.styles.add({ light: {}, narrow: { display: 'none' }, print: { display: 'none' } })
  const unbroken = scope.styles.add({ light: {}, print: { breakInside: 'avoid', pageBreakInside: 'avoid' } })

  return (
    <div id={id} role={label ? 'group' : undefined} aria-label={label}>
      {rows.map((cells, rowIndex) => {
        const row = (
          <Row key={rowIndex} className={unbroken} style={{ width: '100%', tableLayout: 'fixed', borderCollapse: 'separate' }}>
            {cells.flatMap((item, index) => [
              ...(index > 0
                ? [
                    <Column key={`gap-${index}`} className={gutter} width={columnGap} style={{ width: px(columnGap), padding: 0, fontSize: 0, lineHeight: 0 }}>
                      &nbsp;
                    </Column>,
                  ]
                : []),
              item ? (
                <Cell
                  key={index}
                  item={item}
                  {...(writtenElsewhere(item.written, scope)
                    ? { scope: item.written, readers: readersIn(item.written), own: ownAttributes(item.written, scope) }
                    : { scope, readers })}
                  narrow={index > 0 ? stacked.next : stacked.first}
                />
              ) : (
                <Column key={index} className={hidden} style={{ padding: 0 }} />
              ),
            ])}
          </Row>
        )
        return rowIndex === 0 ? (
          row
        ) : (
          <Section key={rowIndex} style={{ paddingTop: px(rowGap) }}>
            {row}
          </Section>
        )
      })}
    </div>
  )
}

/**
 * One cell: line 1 the icon, `--size-px-1`, the caps label, on a line as
 * tall as a value line (spec-grid.module.css `.label`), so label → value is
 * the value pitch; then the value, flush with the column edge.
 */
function Cell(props: {
  item: SpecGridItemProps
  scope: EmailScope
  readers: Readers
  narrow: React.CSSProperties
  /** The item's `dir` and `lang` where they aren't the grid's. */
  own?: { dir?: string; lang?: string }
}) {
  const { item, scope, readers, narrow, own } = props
  const { label: labelText, icon, estimated = false, children } = item

  const rule = part(scope, readers, (read) => ({ borderTopColor: read(estimated ? '--role-rule' : '--role-hairline') }), narrow)
  /*
   * The label's line is a value line, `calc(--fgd-font-size-body-ui *
   * --font-lineheight-3)`: a length, which the browser rounds to its layout
   * unit where the value's unitless leading floors (type.ts). In print, the
   * print sizes.
   */
  const bodyUi = typeSize('bodyUi')
  const valueLine = (read: Read) => (read.mode === 'print' ? typePrint('bodyUi').lineHeight : px(bodyUi.wide * 1.5))
  const label = part(
    scope,
    readers,
    (read) => ({ ...typeStyle('label', read, true), lineHeight: valueLine(read), color: read('--role-muted') }),
    { ...typeNarrow('label', readers.light), lineHeight: px(bodyUi.narrow * 1.5) }
  )
  const value = part(
    scope,
    readers,
    (read) =>
      ({
        ...typeStyle('bodyUi', read),
        color: read('--primary12'),
        fontVariantNumeric: 'lining-nums tabular-nums',
        // The reset's wrapping of a `dd`.
        textWrap: 'pretty',
        overflowWrap: 'break-word',
      }) as React.CSSProperties,
    typeNarrow('bodyUi', readers.light)
  )
  // The icon, centred in the label's line as the flex row centres it.
  const iconOffset = (line: string | number | undefined) => `calc((${line} - ${px(glyphPx.inline)}) / 2)`
  const glyph = icon
    ? (() => {
        const paint = (read: Read): React.CSSProperties => ({ color: read('--role-muted') })
        const className = scope.styles.add({
          light: paint(readers.light),
          dark: paint(readers.dark),
          print: { ...paint(readers.print), marginTop: iconOffset(typePrint('bodyUi').lineHeight) },
          narrow: { marginTop: iconOffset(px(bodyUi.narrow * 1.5)) },
        })
        return (
          <Glyph
            name={icon}
            className={className}
            style={{ ...paint(readers.light), verticalAlign: 'top', marginTop: iconOffset(label.style.lineHeight), marginRight: px(iconGap) }}
          />
        )
      })()
    : null

  return (
    <Column
      {...own}
      className={rule.className}
      valign="top"
      style={{
        padding: 0,
        paddingTop: px(cellPad),
        borderTopWidth: px(borderPx[1]),
        borderTopStyle: estimated ? 'dotted' : 'solid',
        ...rule.style,
        verticalAlign: 'top',
      }}
    >
      {/* A `dt`'s wrapping: long words break. */}
      <Text className={label.className} style={{ ...label.style, margin: 0, overflowWrap: 'break-word' }}>
        {glyph}
        {labelText}
      </Text>
      <div className={value.className} style={{ ...value.style, margin: 0 }}>
        {estimated ? '≈ ' : null}
        {children}
      </div>
    </Column>
  )
}

/**
 * One spec cell: icon and caps label on line 1, the value (`type-body-ui`)
 * below. Units sit outside the figure after a no-break space, metric in
 * parentheses: "28–34 cm (11–13 in)". On its own it renders as a grid of
 * one.
 */
export function SpecGridItem(props: SpecGridItemProps) {
  const scope = emailScope(props)
  if (collecting.has(scope.chain)) return <SpecGridPart item={{ ...props, written: scope }} />
  return (
    <SpecGrid>
      <SpecGridItem {...props} />
    </SpecGrid>
  )
}
