import * as React from 'react'
import { Column, Row, Section } from 'react-email'

import { emailScope } from '../../utils/email/expand'
import { componentNode, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typePrint, typeRoles, typeSize, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { StatusGlyph, statusScales } from '../../utils/StatusGlyph'

/** A status beside the value: `warning` ▲ "Near limit", `danger` ◆ "Over limit", `success` ●. */
export type MeterStatus = 'success' | 'warning' | 'danger'

/** Props for Meter: the value and range, the kind and color axes, the label, format, stops, threshold and status of the web Meter. */
export interface MeterProps {
  /** The measured value, between `min` and `max`; for `ordinal`, the index of the active stop. */
  value: number
  /** The low end of the range. Default `0`. */
  min?: number
  /** The high end of the range: the goal. Default `100`. */
  max?: number
  /**
   * `bar` (default): an outlined 8 px track with a solid indicator. `steps`:
   * one outlined 12 px cell per unit (`max` − `min` cells). `ordinal`: a
   * 1 px track with a tick and a caps label per stop, the active stop bold,
   * larger and pointed to. `ring`: a 2 px arc beside its value.
   */
  kind?: 'bar' | 'steps' | 'ordinal' | 'ring'
  /** Primary Radix scale: track, indicator, ticks, stops and text. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: unused, so a meter never reads as a chart series. Never defaulted. */
  secondary?: RadixScale
  /** The label, in caps (`type-label`); author it in sentence case. */
  label?: React.ReactNode
  /** Formats the value as Base UI's Meter does: `Intl.NumberFormat` options for `value` (a currency, say). Default: the percent of the range. */
  format?: Intl.NumberFormatOptions
  /** The locale `format` formats in. Default: the email's `lang`. */
  locale?: Intl.LocalesArgument
  /** Formats the visible value (`type-data`): "62%", "$32,400 of $50,000". Default: the formatted value. */
  formatValue?: (formattedValue: string, value: number) => React.ReactNode
  /** `ordinal` only: the stop labels in order (author them in sentence case; the caps are set). `min` becomes 0 and `max` the last index. */
  stops?: readonly string[]
  /** A limit or milestone, drawn as a --size-px-2-5 tick at --border-size-2 across the track (`bar`). */
  threshold?: number
  /** The status beside the value; always with `statusText`. */
  status?: MeterStatus
  /** The status word: "Near limit", "Goal met". */
  statusText?: React.ReactNode
}

// meter.module.css: the track --size-px-2 tall with a --border-size-1 edge; the threshold tick --size-px-2-5 at --border-size-2.
const edge = borderPx[1]
const trackInner = sizePx[2] - 2 * edge
const tick = borderPx[2]
const overhang = (sizePx['2-5'] - sizePx[2]) / 2
// Steps: --size-px-2-5 cells, --border-size-2 apart. Ring and stop track: --size-px-4. Status glyph: --size-px-3.
const cell = sizePx['2-5']
const ringSize = sizePx[4]
const glyphSize = sizePx[3]
/** A type role's line box at the email's width, in px. */
function lineOf(role: TypeRole) {
  return typeRoles[role].size.wide * typeRoles[role].leading
}

// The value's line box (type-data), which the readout's parts are centred on.
const readoutLine = lineOf('data')

/**
 * `pattern-hatch` (utils/pattern.module.css), which the web's indicator and
 * filled cells print as: 1 px lines at 45°, on the 8 px tile's 5.66 px
 * pitch, here a gradient. Printed exactly (`print-color-adjust`), as the
 * web's mark layer is, so it prints where fills don't.
 */
function hatch(read: Read): React.CSSProperties {
  return {
    backgroundImage: `repeating-linear-gradient(135deg, ${read('--primary12')} 0 1px, transparent 1px ${px(8 / Math.SQRT2)})`,
    WebkitPrintColorAdjust: 'exact',
    printColorAdjust: 'exact',
  }
}

/** A row of equal or fixed columns whose cells keep their own borders (the email collapses table borders). */
const fixedRow: React.CSSProperties = { tableLayout: 'fixed', borderCollapse: 'separate' }

/** A cell that is only its size, borders and fill: no line box of its own in any client. */
const bareCell = { padding: 0, fontSize: 0, lineHeight: 0, msoLineHeightRule: 'exactly' } as React.CSSProperties

function clamp(fraction: number): number {
  return Math.min(1, Math.max(0, fraction))
}

/** The value as Base UI's Meter formats it: `format` on the clamped value, else the percent of the range. */
function formatted(value: number, min: number, max: number, format?: Intl.NumberFormatOptions, locale?: Intl.LocalesArgument) {
  const percent = ((value - min) * 100) / (max - min)
  const percentage = Math.min(100, Math.max(0, Number.isNaN(percent) ? 0 : percent))
  const clamped = Math.min(max, Math.max(min, Number.isNaN(value) ? min : value))
  return format
    ? new Intl.NumberFormat(locale, format).format(clamped)
    : new Intl.NumberFormat(locale, { style: 'percent' }).format(percentage / 100)
}

interface Run {
  start: number
  end: number
  filled: boolean
  /** The run ends at the threshold: the tick's first half is its end edge. */
  tickEnd: boolean
  /** The run starts at the threshold: the tick's second half is its start edge. */
  tickStart: boolean
  /** The empty indicator's value edge, a --border-size-1 line at the track's start. */
  valueEdge: boolean
  /**
   * The indicator's value edge (its `border-inline-end`), a --border-size-1
   * line at the run's end: unseen on its fill, it closes the hatch in print.
   * The tick's half draws it where the value meets the threshold.
   */
  valueEnd: boolean
}

/** The track's runs between 0, the value (none: the tick's ends alone), the threshold and 1, as fractions of its inner width. */
function runs(fraction: number | null, threshold: number | null): Run[] {
  const points = [...new Set([0, fraction ?? 0, ...(threshold == null ? [] : [threshold]), 1])].sort((a, b) => a - b)
  return points
    .slice(1)
    .map((end, index) => ({ start: points[index], end }))
    .filter((run) => run.end > run.start)
    .map((run) => ({
      ...run,
      filled: fraction != null && run.end <= fraction,
      tickEnd: threshold != null && threshold > 0 && run.end === threshold,
      tickStart: threshold != null && threshold < 1 && run.start === threshold,
      valueEdge: fraction === 0 && run.start === 0,
      valueEnd: fraction != null && fraction > 0 && run.end === fraction && !(threshold != null && threshold > 0 && run.end === threshold),
    }))
}

/**
 * The Meter (§10.18; constructions §8.9) in email: a measured value in a
 * known range, drawn in ink only, every part `--primary12` on the ground
 * and the value always in text — a campaign toward its goal ("$32,400 of
 * $50,000"), shifts filled, a level on an ordinal scale. Laid out as the web
 * Meter is below 768 px: the label and readout above a full-width track
 * (the ring inline, beside its value), in tables.
 *
 * What differs: an email has no ARIA meter, so the label and value are read
 * as text (no `getAriaValueText`); the threshold tick hangs below the track
 * by a negative margin, which Gmail and Outlook drop (there it takes 2 px of
 * its own); steps don't wrap (keep `max` − `min` to what a phone fits, 23
 * cells at 360 px); the ring is a block, not inline; and the ring's arc, the
 * status glyph and the ordinal arrow are inline SVG, which Gmail and Outlook
 * on Windows drop: the value, the status word and the bold active stop carry
 * the meaning. The web's `MeterPanel` (rows from 768 px) has no email
 * equivalent: an email is never that wide.
 *
 * In print (meter.module.css) the value prints as the web's: the fill
 * drops and the indicator and filled cells print the 45° hatch inside the
 * outline, closed by the edge at the value; the ordinal line, a fill on
 * screen, prints as a rule; the numeral and status stay.
 */
export function Meter(props: MeterProps) {
  const {
    value,
    min: minProp = 0,
    max: maxProp = 100,
    kind = 'bar',
    primary,
    secondary,
    label,
    format,
    locale,
    formatValue,
    stops,
    threshold,
    status,
    statusText,
  } = props
  const scope = emailScope(props)
  const node = componentNode(scope, { primary, secondary })
  const { light, dark, print } = resolve(scope, node)

  const ordinalStops = kind === 'ordinal' ? (stops ?? []) : null
  const min = ordinalStops ? 0 : minProp
  const max = ordinalStops ? Math.max(ordinalStops.length - 1, 1) : maxProp
  const fraction = clamp((value - min) / (max - min || 1))

  const inked: Inked = (properties, printed) => {
    const paint = (read: Read) => Object.fromEntries(properties.map((property) => [property, read('--primary12')])) as React.CSSProperties
    return {
      className: scope.styles.add({ light: paint(light), dark: paint(dark), print: { ...paint(print), ...printed?.(print) } }),
      style: paint(light),
    }
  }
  const typed: Typed = (role, extra, printExtra = extra) => {
    const paint = (read: Read, own?: React.CSSProperties): React.CSSProperties => ({ ...typeStyle(role, read), color: read('--primary12'), ...own })
    return {
      className: scope.styles.add({ light: paint(light, extra), dark: paint(dark, extra), print: paint(print, printExtra) }),
      style: paint(light, extra),
    }
  }

  // The readout: the value (type-data) and the status, --size-px-2 apart; the ordinal scale's value is its active label.
  const formattedValue = formatted(value, min, max, format, locale ?? scope.lang)
  const valueText = formatValue ? formatValue(formattedValue, value) : formattedValue
  // The status part is its own scope element, in its status scale [D129].
  const statusPart = status ? (
    <MeterStatusPart scope={{ ...scope, chain: [...scope.chain, node] }} status={status} gap={!ordinalStops}>
      {statusText}
    </MeterStatusPart>
  ) : null
  const readoutType = typed('data', { whiteSpace: 'nowrap' })
  const readout = (
    <>
      {ordinalStops ? null : <span style={{ display: 'inline-block', lineHeight: px(readoutLine) }}>{valueText}</span>}
      {statusPart}
    </>
  )
  const labelType = typed('label')
  // The label fills its column, as the grid item does.
  const labelPart = label == null ? null : <span style={{ display: 'block' }}>{label}</span>

  if (kind === 'ring') {
    // Ring: the label, a --border-size-2 arc over a --role-hairline track and the value in one row, --size-px-2 apart.
    const ringPaint = (read: Read) => ({ track: { stroke: read('--role-hairline') }, arc: { stroke: read('--primary12') } })
    const trackClass = scope.styles.add({ light: ringPaint(light).track, dark: ringPaint(dark).track, print: ringPaint(print).track })
    const arcClass = scope.styles.add({ light: ringPaint(light).arc, dark: ringPaint(dark).arc, print: ringPaint(print).arc })
    return (
      <Row width={undefined} align={undefined}>
        <Column valign="middle" className={labelType.className} style={{ ...labelType.style, padding: 0, verticalAlign: 'middle' }}>
          {labelPart}
        </Column>
        <Column valign="middle" style={{ padding: 0, paddingLeft: px(sizePx[2]), verticalAlign: 'middle' }}>
          <svg width={ringSize} height={ringSize} viewBox="0 0 20 20" aria-hidden="true" focusable="false" style={{ display: 'block', width: px(ringSize), height: px(ringSize), overflow: 'visible' }}>
            <circle className={trackClass} cx="10" cy="10" r="9" fill="none" strokeWidth={tick} style={ringPaint(light).track} />
            <circle
              className={arcClass}
              cx="10"
              cy="10"
              r="9"
              fill="none"
              strokeWidth={tick}
              pathLength={100}
              strokeDasharray={`${fraction * 100} 100`}
              transform="rotate(-90 10 10)"
              style={ringPaint(light).arc}
            />
          </svg>
        </Column>
        <Column valign="middle" className={readoutType.className} style={{ ...readoutType.style, padding: 0, paddingLeft: px(sizePx[2]), verticalAlign: 'middle' }}>
          {readout}
        </Column>
      </Row>
    )
  }

  let track: React.ReactNode
  let trackGap = sizePx[1]
  if (kind === 'steps') {
    // Segmented: outlined cells, --border-size-1, --border-size-2 apart; filled cells solid.
    const count = Math.max(0, Math.round(max - min))
    const filled = Math.round(fraction * count)
    const outline = inked(['borderColor'])
    const solid = inked(['borderColor', 'backgroundColor'], hatch)
    track = (
      <Row width={undefined} align={undefined} style={{ borderCollapse: 'separate' }}>
        {Array.from({ length: count }, (_, index) => [
          index > 0 ? <Column key={`gap-${index}`} width={tick} style={{ ...bareCell, width: px(tick) }}>&nbsp;</Column> : null,
          <Column
            key={index}
            className={index < filled ? solid.className : outline.className}
            style={{
              ...bareCell,
              ...(index < filled ? solid.style : outline.style),
              boxSizing: 'border-box',
              width: px(cell),
              height: px(cell),
              borderWidth: px(edge),
              borderStyle: 'solid',
            }}
          >
            &nbsp;
          </Column>,
        ])}
      </Row>
    )
  } else if (ordinalStops) {
    track = <OrdinalTrack count={ordinalStops.length} active={Math.round(value)} inked={inked} />
  } else {
    // Linear: the --border-size-1 outlined track, the indicator solid to the value and closed by its edge; the threshold tick crosses it.
    const limit = threshold == null ? null : clamp((threshold - min) / (max - min || 1))
    const border = inked(['borderColor'])
    // A run: filled to the value, a half of the tick on the edge it shares with the threshold.
    const runCell = (run: Run, index: number, all: Run[], height: number) => {
      const paint = inked(
        [
          ...(run.filled ? (['backgroundColor'] as const) : []),
          ...(run.tickEnd || run.valueEnd ? (['borderRightColor'] as const) : []),
          ...(run.tickStart || run.valueEdge ? (['borderLeftColor'] as const) : []),
        ],
        run.filled ? hatch : undefined
      )
      return (
        <Column
          key={index}
          className={paint.className}
          style={{
            ...bareCell,
            ...paint.style,
            boxSizing: 'border-box',
            height: px(height),
            ...(index < all.length - 1 ? { width: `${(run.end - run.start) * 100}%` } : null),
            ...(run.tickEnd ? { borderRightWidth: px(tick / 2), borderRightStyle: 'solid' } : null),
            ...(run.valueEnd ? { borderRightWidth: px(edge), borderRightStyle: 'solid' } : null),
            ...(run.tickStart || run.valueEdge ? { borderLeftWidth: px(edge), borderLeftStyle: 'solid' } : null),
          }}
        >
          &nbsp;
        </Column>
      )
    }
    /*
     * The tick's ends, (--size-px-2-5 − --size-px-2) / 2 over the track's
     * edges, on its inner width. The one below hangs out of the meter as the
     * web's positioned tick does, by a negative margin; Gmail and Outlook,
     * which drop it, give it 2 px of its own.
     */
    const tickEnd = (below: boolean) =>
      limit == null ? null : (
        <Row style={below ? { marginBottom: px(-overhang) } : undefined}>
          <Column style={{ ...bareCell, padding: `0 ${px(edge)}` }}>
            <Row style={fixedRow}>{runs(null, limit).map((run, index, all) => runCell(run, index, all, overhang))}</Row>
          </Column>
        </Row>
      )
    if (limit != null) trackGap -= overhang
    track = (
      <>
        {tickEnd(false)}
        <Row
          className={border.className}
          style={{
            ...border.style,
            ...fixedRow,
            borderWidth: px(edge),
            borderStyle: 'solid',
          }}
        >
          {runs(fraction, limit).map((run, index, all) => runCell(run, index, all, trackInner))}
        </Row>
        {tickEnd(true)}
      </>
    )
  }

  const root = inked(['color'])
  return (
    <Section className={root.className} style={root.style}>
      {/* Label and readout above the track, on one baseline, --size-px-3 apart (§8.9 responsive baseline). */}
      <Row>
        <Column valign="baseline" className={labelType.className} style={{ ...labelType.style, padding: 0, verticalAlign: 'baseline' }}>
          {labelPart}
        </Column>
        <Column
          align="right"
          valign="baseline"
          className={readoutType.className}
          style={{ ...readoutType.style, width: '1%', padding: 0, paddingLeft: px(sizePx[3]), verticalAlign: 'baseline', textAlign: 'right' }}
        >
          {readout}
        </Column>
      </Row>
      <Row>
        <Column style={{ padding: 0, paddingTop: px(trackGap) }}>{track}</Column>
      </Row>
      {ordinalStops ? (
        <Row>
          <Column style={{ padding: 0, paddingTop: px(sizePx[1]) }}>
            <OrdinalStops stops={ordinalStops} active={Math.round(value)} typed={typed} narrow={{ label: scope.styles.add({ light: {}, narrow: { letterSpacing: '0' } }), gap: scope.styles.add({ light: {}, narrow: { display: 'none' } }) }} />
          </Column>
        </Row>
      ) : null}
    </Section>
  )
}

/** A part's style and its class (the dark rule): `inked` paints properties in the ink, `typed` sets a type role. */
type Painted = { className: string | undefined; style: React.CSSProperties }
/** `properties` in the ink, with what the part prints as besides (`printed`, read in print). */
type Inked = (properties: (keyof React.CSSProperties)[], printed?: (read: Read) => React.CSSProperties) => Painted
/** A type role in the ink, with `extra` after it (`printExtra` in print; default `extra`). */
type Typed = (role: 'label' | 'data', extra?: React.CSSProperties, printExtra?: React.CSSProperties) => Painted

/**
 * The ordinal track, --size-px-4 tall: the active stop's outlined arrow on
 * top, then each stop's tick (--size-px-2 from --size-px-2-5; the active one
 * --border-size-2) crossing the --border-size-1 line from the first stop to
 * the last. Each stop is two half-columns, so a tick sits on its centre.
 */
function OrdinalTrack(props: { count: number; active: number; inked: Inked }) {
  const { count, active, inked } = props
  const halves = Array.from({ length: count * 2 }, (_, index) => index)
  const tickRow = (height: number, line: boolean) => (
    <Row style={fixedRow}>
      {halves.map((half) => {
        const stop = Math.floor(half / 2)
        const right = half % 2 === 1
        // A tick is the right half's start edge, and the left half's end edge too on the active stop.
        const edgeStart = right
        const edgeEnd = !right && stop === active
        const filled = line && half > 0 && half < count * 2 - 1
        const paint = inked(
          [
            ...(filled ? (['backgroundColor'] as const) : []),
            ...(edgeStart ? (['borderLeftColor'] as const) : []),
            ...(edgeEnd ? (['borderRightColor'] as const) : []),
          ],
          // The line is a fill on screen, which doesn't print: a rule as tall in print.
          filled ? (read) => ({ borderTopWidth: px(height), borderTopStyle: 'solid', borderTopColor: read('--primary12') }) : undefined
        )
        return (
          <Column
            key={half}
            className={paint.className}
            style={{
              ...bareCell,
              ...paint.style,
              boxSizing: 'border-box',
              height: px(height),
              ...(edgeStart ? { borderLeftWidth: px(edge), borderLeftStyle: 'solid' } : null),
              ...(edgeEnd ? { borderRightWidth: px(edge), borderRightStyle: 'solid' } : null),
            }}
          >
            &nbsp;
          </Column>
        )
      })}
    </Row>
  )
  const arrow = inked(['stroke'])
  return (
    <>
      <Row style={fixedRow}>
        {Array.from({ length: count }, (_, stop) => (
          <Column key={stop} align="center" valign="top" style={{ ...bareCell, height: px(sizePx['2-5']), verticalAlign: 'top', textAlign: 'center' }}>
            {stop === active ? (
              <svg
                width={sizePx['2-5']}
                height={sizePx[2]}
                viewBox="0 0 12 8"
                aria-hidden="true"
                focusable="false"
                className={arrow.className}
                style={{
                  ...arrow.style,
                  display: 'block',
                  width: px(sizePx['2-5']),
                  height: px(sizePx[2]),
                  margin: '0 auto',
                  overflow: 'visible',
                  fill: 'none',
                  strokeWidth: px(borderPx['1-25']),
                  strokeLinejoin: 'round',
                }}
              >
                <path d="M1 1h10L6 7z" />
              </svg>
            ) : (
              <>&nbsp;</>
            )}
          </Column>
        ))}
      </Row>
      {/* The ticks run --size-px-2 down from --size-px-2-5; the line crosses them --size-px-1 down. */}
      {tickRow(sizePx[1], false)}
      {tickRow(edge, true)}
      {tickRow(sizePx[2] - sizePx[1] - edge, false)}
    </>
  )
}

/**
 * The stop labels under their stops, in caps, --size-px-1 apart; the active
 * one bold and one step larger. Below 480 px (`narrow`) they drop the caps
 * tracking and the gaps between them, whose width the fixed row shares out,
 * so four stops' words (MODERATE) keep whole on a 320 px phone.
 */
function OrdinalStops(props: { stops: readonly string[]; active: number; typed: Typed; narrow: { label?: string; gap?: string } }) {
  const { stops, active, typed, narrow } = props
  const caption = typeSize('caption').wide
  // The active stop takes --fgd-font-size-caption: 8.5 pt in print.
  const captionPrint = parseFloat(String(typePrint('caption').fontSize))
  return (
    <Row style={fixedRow}>
      {stops.flatMap((stop, index) => {
        const type =
          index === active
            ? typed(
                'label',
                { fontWeight: 700, fontSize: px(caption), lineHeight: px(caption * typeRoles.label.leading) },
                { fontWeight: 700, fontSize: `${captionPrint}pt`, lineHeight: `${captionPrint * typeRoles.label.leading}pt` }
              )
            : typed('label')
        return [
          index > 0 ? <Column key={`gap-${index}`} width={sizePx[1]} className={narrow.gap} style={{ ...bareCell, width: px(sizePx[1]) }} /> : null,
          <Column
            key={index}
            align="center"
            valign="top"
            className={[type.className, narrow.label].filter(Boolean).join(' ')}
            style={{ ...type.style, padding: 0, verticalAlign: 'top', textAlign: 'center', overflowWrap: 'anywhere' }}
          >
            {stop}
          </Column>,
        ]
      })}
    </Row>
  )
}

/** The status: the §1.5.4 glyph in --role-status of its own status scale, then the word in type-caption --primary12. */
function MeterStatusPart(props: { scope: EmailScope; status: MeterStatus; gap: boolean; children?: React.ReactNode }) {
  const { scope, status, gap, children } = props
  const { light, dark, print } = resolve(scope, componentNode(scope, { secondary: statusScales[status] }))
  const glyph = (read: Read): React.CSSProperties => ({
    color: read('--role-status'),
    fill: read('--role-status-fill'),
    stroke: read('--role-status-fill'),
  })
  const word = (read: Read): React.CSSProperties => ({ ...typeStyle('caption', read), color: read('--primary12') })
  const wordLine = lineOf('caption')
  return (
    <>
      <StatusGlyph
        status={status}
        width={glyphSize}
        height={glyphSize}
        className={scope.styles.add({ light: glyph(light), dark: glyph(dark), print: glyph(print) })}
        style={{
          ...glyph(light),
          display: 'inline-block',
          width: px(glyphSize),
          height: px(glyphSize),
          verticalAlign: 'top',
          marginTop: px((readoutLine - glyphSize) / 2),
          marginLeft: gap ? px(sizePx[2]) : 0,
          marginRight: px(sizePx[1]),
          overflow: 'visible',
          strokeWidth: px(borderPx['1-5']),
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }}
      />
      {children == null ? null : (
        // Its own line box, centred on the value's as the readout's flex row centres it.
        <span
          className={scope.styles.add({ light: word(light), dark: word(dark), print: word(print) })}
          style={{ ...word(light), display: 'inline-block', verticalAlign: 'top', marginTop: px((readoutLine - wordLine) / 2) }}
        >
          {children}
        </span>
      )}
    </>
  )
}
