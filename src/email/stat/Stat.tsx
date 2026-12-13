import * as React from 'react'
import { Column, Row, Section, markAsElement } from 'react-email'

import { emailScope, expandEmail } from '../../utils/email/expand'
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
import type { PartStyle } from '../../utils/email/styles'
import { borderPx, px, sizePx, spaceMargin } from '../../utils/email/tokens'
import { typeSize } from '../../utils/email/type'
import { lineHeightPx as leading, typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/** Props for StatBlock: the kind, compact and color axes, and the stats. */
export interface StatBlockProps {
  /**
   * `row` (default): 1–4 rule-topped cells. `hero`: one numeral on the
   * mount, centered, with a caption, once per email and only on light
   * grounds and night (never forest or saturated grounds). `inline`: one
   * numeral in running text with its qualifier.
   */
  kind?: 'row' | 'hero' | 'inline'
  /**
   * Sets every figure in `type-stat-compact`. Default: on for four or more
   * stats, at every width, so figures never change size as the row wraps.
   */
  compact?: boolean
  /** Primary Radix scale: every text and the cell rules. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: only the hero's mount. Never defaulted. */
  secondary?: RadixScale
  id?: string
  /** `Stat` elements: 1–4 in a row, exactly one in a hero or inline block. */
  children?: React.ReactNode
}

type StatDeltaProps =
  | {
      /** The change as words: "12% since 2025". Drawn after a ▲ or ▼, never color alone. */
      delta: React.ReactNode
      /** The direction of `delta`: `up` ▲ or `down` ▼. Default `up`. */
      deltaDirection?: 'up' | 'down'
      /** The glyph's accessible name: "Up" or "Down". */
      deltaLabel: string
    }
  | { delta?: undefined; deltaDirection?: 'up' | 'down'; deltaLabel?: string }

/** Props for Stat: the label, figure, unit, qualifier, delta and source of one stat. */
export type StatProps = StatOwnProps & StatDeltaProps

interface StatOwnProps {
  /** The caps label above the figure (`type-label`); author it in sentence case. */
  label?: React.ReactNode
  /**
   * The figure in lining tabular numerals, with locale separators and a
   * stated rounding ("1,240", "15,000+", "≈ 2.4 M"). A currency symbol
   * leads it at full size.
   */
  value: React.ReactNode
  /** The unit, set after a space at roughly half the figure's size. */
  unit?: React.ReactNode
  /** A qualifier ("per plot") in `type-caption`. */
  qualifier?: React.ReactNode
  /** The source: a note reference (§8.12), in `type-small`. */
  source?: React.ReactNode
}

/*
 * Geometry (stat.module.css), in px: the cell's gap (--size-px-2, compact
 * --size-px-1), its padding above (--size-px-3) under a --border-size-1
 * rule, the row gap (--size-px-5) and column gap (--fgd-space-margin), the
 * delta glyph (--size-px-3) and its gap (--size-px-1), the hero's gap
 * (--size-px-2-5) and its caption's (--size-px-1).
 */
const cellGap = { default: sizePx[2], compact: sizePx[1] }
const cellPad = sizePx[3]
const rowGap = sizePx[5]
const columnGap = spaceMargin.wide
const deltaGlyph = sizePx[3]
const deltaGap = sizePx[1]
const heroGap = sizePx['2-5']
const captionGap = sizePx[1]

/*
 * The hero's mount (§6.6): --fgd-size-art-s wide at 142 / 140, as two
 * ellipses: the under-disc (--secondary7), about the whole box, and on it
 * the front disc (--secondary9), the hand-cut path's bounds (x 5–139,
 * y 4.5–135.5 of the viewBox). Inline SVG doesn't survive Gmail and Outlook
 * on Windows, and the numeral on it would be lost with it; the under-disc
 * shows as an even rim, not the web's 8° crescents.
 */
const mountWidth = 152
const mountHeight = (mountWidth * 140) / 142
const discWidth = Math.round((134 / 142) * mountWidth)
const discHeight = Math.round((131 / 140) * mountHeight)

/** Characters in a plain-text figure; 0 when the figure isn't plain text (Stat.tsx `figureLength`). */
function figureLength(value: React.ReactNode): number {
  if (typeof value === 'string' || typeof value === 'number') return String(value).replace(/\s/g, '').length
  return 0
}

/** The chains of the scopes StatBlock reads its Stats in: there a Stat hands its props up instead of rendering. */
const collecting = new WeakSet<EmailScope['chain']>()

/** A Stat as its StatBlock reads it, with the scope it was written in. */
type ReadStat = StatProps & { written: EmailScope }

/** A Stat read by its StatBlock. Never rendered: a Stat outside a StatBlock renders as a block of one. */
function StatPart(_props: { stat: ReadStat }): React.ReactNode {
  throw new Error('@fairgarden/design email: a Stat renders only inside an <Email>.')
}
markAsElement(StatPart)

/** Flattens the expanded children into the Stats they hold. */
function readStats(node: React.ReactNode, stats: ReadStat[] = []): ReadStat[] {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode; stat?: ReadStat }>(child)) return
    if (child.type === StatPart) stats.push(child.props.stat!)
    else readStats(child.props.children, stats)
  })
  return stats
}

/** The light, dark and print readers a block's parts are painted through. */
interface Readers {
  light: Read
  dark: Read
  print: Read
}

/** One element's style in each mode (light inline), its narrow sizes, and its class. */
function part(scope: EmailScope, paint: (read: Read) => React.CSSProperties, readers: Readers, narrow?: React.CSSProperties) {
  const style = paint(readers.light)
  const rules: PartStyle = { light: style, dark: paint(readers.dark), print: paint(readers.print), narrow }
  return { style, className: scope.styles.add(rules) }
}

/**
 * React Email's Text with its 14/24 px and 16 px margins overridden, and
 * the reset's wrapping (reset.css): `dd`, `p` and `figcaption` wrap
 * `pretty`; the label, a `dt`, only breaks long words.
 */
function textStyle(style: React.CSSProperties, marginTop = 0, pretty = true): React.CSSProperties {
  return {
    ...style,
    marginTop: px(marginTop),
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    ...(pretty ? { textWrap: 'pretty' } : null),
    overflowWrap: 'break-word',
  } as React.CSSProperties
}

/**
 * The ▲ or ▼ of a delta, as stat.module.css draws it (a 12 × 10 triangle in
 * a --size-px-3 box) but in borders, which Gmail keeps where it drops SVG;
 * Outlook on Windows, which draws neither, reads the character.
 */
function DeltaGlyph(props: { direction: 'up' | 'down'; label: string; ink: { light: string; dark: string; print: string }; lineHeight: number; scope: EmailScope }) {
  const { direction, label, ink, lineHeight, scope } = props
  const side = direction === 'up' ? 'borderBottomColor' : 'borderTopColor'
  const className = scope.styles.add({ light: { [side]: ink.light }, dark: { [side]: ink.dark }, print: { [side]: ink.print } })
  return (
    <>
      <span
        role="img"
        aria-label={label}
        className={className}
        style={
          {
            display: 'inline-block',
            width: 0,
            height: 0,
            verticalAlign: 'top',
            // Centred in the line as the flex row centres the glyph box; the triangle sits 3 px into it.
            margin: `${px((lineHeight - deltaGlyph) / 2 + 3)} ${px(2 + deltaGap)} 0 2px`,
            borderStyle: 'solid',
            borderWidth: direction === 'up' ? '0 6px 10px' : '10px 6px 0',
            borderColor: 'transparent',
            [side]: ink.light,
            msoHide: 'all',
          } as React.CSSProperties
        }
      />
      <span dangerouslySetInnerHTML={{ __html: `<!--[if mso]>${direction === 'up' ? '&#9650;' : '&#9660;'}&nbsp;<![endif]-->` }} />
    </>
  )
}

interface Resolved extends Readers {
  scope: EmailScope
  compact: boolean
}

/** A stat's caption lines below its figure: qualifier, delta and source, each `gap` below the last. */
function lines(stat: StatProps, ctx: Resolved, gap: number, align?: 'center') {
  const { scope, light, dark, print } = ctx
  const ink = (role: TypeRole) => (read: Read): React.CSSProperties => ({ ...typeStyle(role, read), color: read('--primary12') })
  const textAlign = align ? { textAlign: align } : null
  const out: React.ReactNode[] = []
  if (stat.qualifier != null) {
    const { style, className } = part(scope, ink('caption'), ctx)
    out.push(
      <Text key="qualifier" className={className} style={textStyle({ ...style, ...textAlign }, gap)}>
        {stat.qualifier}
      </Text>
    )
  }
  if (stat.delta != null) {
    const { style, className } = part(scope, ink('caption'), ctx)
    const direction = stat.deltaDirection ?? 'up'
    out.push(
      <Text key="delta" className={className} style={textStyle({ ...style, ...textAlign }, gap)}>
        <DeltaGlyph
          direction={direction}
          label={stat.deltaLabel}
          ink={{ light: light('--primary12'), dark: dark('--primary12'), print: print('--primary12') }}
          lineHeight={parseFloat(String(style.lineHeight))}
          scope={scope}
        />
        {stat.delta}
      </Text>
    )
  }
  if (stat.source != null) {
    const { style, className } = part(scope, ink('small'), ctx)
    out.push(
      <Text key="source" className={className} style={textStyle({ ...style, ...textAlign }, gap)}>
        {stat.source}
      </Text>
    )
  }
  return out
}

/** The figure and its unit; on the hero's mount both take `--role-solid-label` [D208]. */
function figure(stat: StatProps, ctx: Resolved, options: { onMount?: boolean; marginTop?: number; align?: 'center' } = {}) {
  const { scope, compact } = ctx
  // The hero's numeral is always type-stat; its unit follows `compact`, as on the web.
  const role: TypeRole = compact && !options.onMount ? 'statCompact' : 'stat'
  const unitRole: TypeRole = compact ? 'subhead' : 'lead'
  const color = (read: Read) => read(options.onMount ? '--role-solid-label' : '--primary12')
  const numeral = part(scope, (read) => ({ ...typeStyle(role, read), color: color(read) }), ctx, typeNarrow(role, ctx.light))
  // The unit's line-height is `inherit`: the figure's leading, 1, times the unit's own size.
  const unitSize = typeSize(unitRole)
  const unit = part(
    scope,
    (read) => {
      const type = typeStyle(unitRole, read)
      // In print the same: the unit's own print size, times 1.
      return { ...type, lineHeight: read.mode === 'print' ? type.fontSize : leading(unitSize.wide), color: color(read) }
    },
    ctx,
    { ...typeNarrow(unitRole, ctx.light), lineHeight: leading(unitSize.narrow) }
  )
  return (
    <Text
      key="figure"
      className={numeral.className}
      style={textStyle({ ...numeral.style, ...(options.align ? { textAlign: options.align } : null) }, options.marginTop)}
    >
      {stat.value}
      {stat.unit == null ? null : (
        <span className={unit.className} style={unit.style}>
          {/* A no-break space, as on the web: the unit never wraps away from its figure. */}
          {'\u00A0'}
          {stat.unit}
        </span>
      )}
    </Text>
  )
}

/** The caps label, `type-label` in `--primary12`. */
function label(stat: StatProps, ctx: Resolved, align?: 'center', marginTop = 0) {
  if (stat.label == null) return null
  const { style, className } = part(ctx.scope, (read) => ({ ...typeStyle('label', read), color: read('--primary12') }), ctx)
  // A row's label is a `dt`; the hero's sits in the figcaption.
  return (
    <Text key="label" className={className} style={textStyle({ ...style, ...(align ? { textAlign: align } : null) }, marginTop, align === 'center')}>
      {stat.label}
    </Text>
  )
}

/** A row's cell: the label, figure, qualifier, delta and source under the hairline rule. */
function cell(stat: StatProps, ctx: Resolved) {
  const gap = ctx.compact ? cellGap.compact : cellGap.default
  return [label(stat, ctx), figure(stat, ctx, { marginTop: stat.label == null ? 0 : gap }), ...lines(stat, ctx, gap)]
}

/**
 * The stat block (§12.10; stat typography §8.8; column counts §5.10.2) in
 * email: one to four sourced headline numbers, pure type, so it works on
 * every ground. Every text is `--primary12` and the cell rules
 * `--role-hairline`, resolved where the block sits [D148].
 *
 * `row` lays its cells out as the web's `stat-row` container does at the
 * email's widths: at 600 px (a 360–768 px container) two and four stats go
 * 2-up (1-up when a figure runs past 5 characters) and one or three stats
 * 1-up; below 480 px (under 360 px) every stat is 1-up. Outlook on Windows,
 * which reads no media queries, keeps the wide layout. Its cells are list
 * items, where the web's row is a `dl`.
 *
 * In print (stat.module.css) two stats print 2-up, three 3-up and four
 * 4-up, long figures 2-up, each cell kept whole: the row's tables give way
 * to a grid where the client prints with CSS grid (Apple Mail, Gmail and
 * Outlook.com in a browser; Outlook on Windows prints the screen's rows).
 * The hero's mount prints white, its numeral black.
 *
 * `hero` draws its mount as two ellipses, the front disc in `--secondary9`
 * on the under-disc in `--secondary7`: inline SVG doesn't survive Gmail or
 * Outlook on Windows (which draws them square), so the hand-cut outline and
 * the under-disc's 8° crescents become an even rim. The delta's ▲ and ▼ are
 * border triangles, with the character for Outlook on Windows.
 */
export function StatBlock(props: StatBlockProps) {
  const { kind = 'row', compact, primary, secondary, id, children } = props
  const scope = emailScope(props)
  const reading = collectingScope(scope)
  collecting.add(reading.chain)
  const stats = readStats(expandEmail(children, reading))
  const count = stats.length
  const readers = resolve(scope, componentNode(scope, { primary, secondary }))
  const { light, dark, print } = readers
  const ctx: Resolved = { scope, ...readers, compact: compact ?? count >= 4 }
  /** What a stat's own texts are painted in: the block's scope, or the stat's where it was written in another. */
  const within = (stat: ReadStat): Resolved =>
    writtenElsewhere(stat.written, scope)
      ? { ...ctx, ...resolve(stat.written, componentNode(stat.written, { primary, secondary })), scope: stat.written }
      : ctx

  if (kind === 'inline') {
    const stat = stats[0]
    if (!stat) return null
    const at = within(stat)
    const base = part(at.scope, (read) => ({ color: read('--primary12') }), at)
    // The qualifier is type-caption at the running text's size and leading.
    const qualifier = part(at.scope, (read) => {
      const { fontSize: _size, lineHeight: _leading, ...caption } = typeStyle('caption', read)
      return { ...caption, color: read('--primary12') }
    }, at)
    return (
      <span id={id} {...ownAttributes(stat.written, scope)} className={base.className} style={base.style}>
        <span style={{ fontWeight: 700, fontVariantNumeric: 'lining-nums tabular-nums' }}>
          {stat.value}
          {stat.unit == null ? null : '\u00A0'}
          {stat.unit}
        </span>
        {stat.qualifier == null ? null : (
          <>
            {' '}
            <span className={qualifier.className} style={qualifier.style}>
              {stat.qualifier}
            </span>
          </>
        )}
      </span>
    )
  }

  if (kind === 'hero') {
    const stat = stats[0]
    if (!stat) return null
    // The mount is decoration: in print its discs are white (no fill prints), the numeral black on paper.
    const disc = part(scope, (read) => ({ backgroundColor: read('--secondary9') }), readers)
    const under = part(scope, (read) => ({ backgroundColor: read('--secondary7') }), readers)
    const caption = [
      label(stat, within(stat), 'center'),
      ...lines(stat, within(stat), captionGap, 'center'),
    ].filter(Boolean) as React.ReactElement<{ style: React.CSSProperties }>[]
    return (
      <Section id={id} {...ownAttributes(stat.written, scope)} style={{ width: '100%', textAlign: 'center' }}>
        <Row align="center" width={mountWidth} style={{ width: px(mountWidth), margin: '0 auto' }}>
          <Column
            align="center"
            valign="middle"
            className={under.className}
            style={{ ...under.style, width: px(mountWidth), height: px(mountHeight), padding: 0, borderRadius: '50%', verticalAlign: 'middle' }}
          >
            <Row align="center" width={discWidth} style={{ width: px(discWidth), margin: '0 auto' }}>
              <Column
                align="center"
                valign="middle"
                className={disc.className}
                style={{ ...disc.style, width: px(discWidth), height: px(discHeight), padding: 0, borderRadius: '50%', verticalAlign: 'middle', textAlign: 'center' }}
              >
                {figure(stat, within(stat), { onMount: true, align: 'center' })}
              </Column>
            </Row>
          </Column>
        </Row>
        {caption.length > 0 ? (
          <Section style={{ paddingTop: px(heroGap), textAlign: 'center' }}>
            {caption.map((element, index) =>
              index === 0 ? React.cloneElement(element, { style: { ...element.props.style, marginTop: 0 } }) : element
            )}
          </Section>
        ) : null}
      </Section>
    )
  }

  // Row: cells span the stat-row container's 12 tracks (see the JSDoc).
  const long = stats.some((stat) => figureLength(stat.value) > 5)
  const perRow = (count === 2 || count >= 4) && !long ? 2 : 1
  const rows: (ReadStat | null)[][] = []
  for (let index = 0; index < count; index += perRow) {
    const slice: (ReadStat | null)[] = stats.slice(index, index + perRow)
    while (slice.length < perRow) slice.push(null)
    rows.push(slice)
  }

  const rule = (read: Read): React.CSSProperties => ({ borderTopColor: read('--role-hairline') })
  const ruleStyle = rule(light)
  /*
   * In print (stat.module.css) two stats print 2-up, three 3-up, four 4-up,
   * long figures 2-up, each cell whole, no column gap (the print
   * --fgd-space-margin): the block's cell is that grid, the rows' tables
   * between it and the stats' cells drop their boxes (`display: contents`),
   * and the gap cells go.
   */
  const printAcross = long ? 2 : Math.min(count, 4)
  const narrowCell = { display: 'block', width: '100%' }
  const printCell: React.CSSProperties = { display: 'block', width: 'auto', marginTop: '0', breakInside: 'avoid' }
  const first = scope.styles.add({ light: ruleStyle, dark: rule(dark), print: { ...rule(print), ...printCell }, narrow: narrowCell })
  const next = scope.styles.add({
    light: ruleStyle,
    dark: rule(dark),
    print: { ...rule(print), ...printCell },
    narrow: { ...narrowCell, marginTop: px(rowGap) },
  })
  const hidden = scope.styles.add({ light: {}, narrow: { display: 'none' }, print: { display: 'none' } })
  const grid = scope.styles.add({
    light: {},
    print: { display: 'grid', gridTemplateColumns: `repeat(${printAcross}, minmax(0, 1fr))`, columnGap: '0', rowGap: px(rowGap) },
  })
  const flat = scope.styles.add({ light: {}, print: { display: 'contents' } })
  if (flat) scope.styles.addRaw('print', `${flat}>`, `.${flat}>tbody,.${flat}>tbody>tr{display:contents!important}`, 'print')
  // The block's table and row are blocks in print, so its cell, the grid, is as wide as the block.
  const block = scope.styles.add({ light: {}, print: { display: 'block' } })
  if (block) scope.styles.addRaw('print', `${block}>`, `.${block}>tbody,.${block}>tbody>tr{display:block!important}`, 'print')

  return (
    // A list: the web's row is a `dl`, which email tables can't be; each stat is a list item.
    <Section id={id} role="list" className={block} tdClassName={grid} style={{ width: '100%' }}>
      {rows.map((cells, rowIndex) => {
        const row = (
          <Row key={rowIndex} className={flat} style={{ width: '100%', tableLayout: 'fixed' }}>
            {cells.flatMap((stat, index) => [
              ...(index > 0
                ? [
                    <Column key={`gap-${index}`} className={hidden} width={columnGap} style={{ width: px(columnGap), padding: 0, fontSize: 0, lineHeight: 0 }}>
                      &nbsp;
                    </Column>,
                  ]
                : []),
              stat ? (
                <Column
                  key={index}
                  {...ownAttributes(stat.written, scope)}
                  role="listitem"
                  className={index > 0 ? next : first}
                  valign="top"
                  style={{
                    padding: 0,
                    paddingTop: px(cellPad),
                    borderTopWidth: px(borderPx[1]),
                    borderTopStyle: 'solid',
                    ...ruleStyle,
                    verticalAlign: 'top',
                  }}
                >
                  {cell(stat, within(stat))}
                </Column>
              ) : (
                <Column key={index} className={hidden} style={{ padding: 0 }} />
              ),
            ])}
          </Row>
        )
        return rowIndex === 0 ? row : (
          <Section key={rowIndex} className={flat} tdClassName={flat} style={{ paddingTop: px(rowGap) }}>
            {row}
          </Section>
        )
      })}
    </Section>
  )
}

/**
 * One stat inside a `StatBlock`: label, figure with unit, qualifier, delta
 * and source. Give every stat a label, a unit where one applies, and a
 * source. On its own it renders as a block of one.
 */
export function Stat(props: StatProps) {
  const scope = emailScope(props)
  if (collecting.has(scope.chain)) return <StatPart stat={{ ...props, written: scope }} />
  return (
    <StatBlock>
      <Stat {...props} />
    </StatBlock>
  )
}
