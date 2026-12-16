import * as React from 'react'
import { Column, Heading, Row, Section } from 'react-email'

import { Badge } from '../badge/Badge'
import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { painter } from '../../utils/email/painter'
import { componentNode, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle } from '../../utils/email/type'
import { formatInteger } from '../../utils/numerals'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import type { Status } from '../../utils/StatusGlyph'

/** Where a motion stands: as the web Motion's `status`. */
export type MotionStatus = 'pending' | 'adopted' | 'failed' | 'withdrawn' | 'tabled'

const badgeStatus: Record<MotionStatus, Status> = {
  pending: 'info',
  adopted: 'success',
  failed: 'danger',
  withdrawn: 'info',
  tabled: 'info',
}

/** Props for the email Motion: the title, its number and status, and its parts. */
export interface MotionProps {
  /** What it moves: "To adopt the 2027 budget". */
  title: React.ReactNode
  /** The title's heading level. Default 3. */
  headingLevel?: 2 | 3 | 4
  /** Its number, in caps above the title: "Motion 4". */
  number?: React.ReactNode
  /** Where it stands; the badge's status follows it. */
  status: MotionStatus
  /** The status's words: "Adopted". */
  statusLabel: React.ReactNode
  /** Its parts: `MotionFacts`, `MotionTally`, Text. */
  children?: React.ReactNode
  /** Primary Radix scale. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the tally's bars (`--role-pill`). Never defaulted. */
  secondary?: RadixScale
}

/** A tally's state, by the chain of the scope it hands its rows. */
const tallies = new WeakMap<EmailScope['chain'], { total: number; locale: string; rows: number; seen: number }>()

/**
 * Motion (§12.26) in email: a motion's result in the minutes or the notice
 * that it passed: its number, title and status badge, its facts, and the
 * tally, each choice's count beside a bar on an outlined track. Between
 * hairlines, its parts --size-px-3 apart, as on the web.
 *
 * What differs: no Ballot, since an email can't hold a form; link the vote
 * with a Button. The status badge's glyph is SVG, which Gmail and Outlook
 * drop: its word carries the status. In print the bars print solid, as the
 * web's do.
 */
export function Motion(props: MotionProps) {
  const { title, headingLevel = 3, number, status, statusLabel, children, primary, secondary } = props
  const scope = emailScope(props)
  const node = componentNode(scope, { primary, secondary })
  const inner: EmailScope = { ...scope, chain: [...scope.chain, node] }
  const paint = painter(scope, node)
  const rule = paint((read) => ({ borderTopColor: read('--role-rule'), borderBottomColor: read('--role-rule') }))
  const numberPaint = paint((read) => ({ ...typeStyle('label', read), color: read('--role-muted'), margin: 0 }), typeNarrow('label', paint.light))
  const titlePaint = paint(
    (read) => ({ ...typeStyle('itemhead', read), color: read('--primary12'), margin: 0, overflowWrap: 'break-word' }),
    typeNarrow('itemhead', paint.light)
  )

  const parts = React.Children.toArray(children)
  return (
    <Section
      className={rule.className}
      style={{
        ...rule.style,
        width: '100%',
        borderTopWidth: px(borderPx[1]),
        borderTopStyle: 'solid',
        borderBottomWidth: px(borderPx[1]),
        borderBottomStyle: 'solid',
        padding: `${px(sizePx[3])} 0`,
      }}
    >
      {number != null ? (
        <div style={{ paddingBottom: px(sizePx[1]) }}>
          <p className={numberPaint.className} style={numberPaint.style}>
            {number}
          </p>
        </div>
      ) : null}
      {/* The title, and its status at the end, --size-px-3 apart. */}
      <Row>
        <Column style={{ verticalAlign: 'top' }}>
          <Heading as={`h${headingLevel}`} className={titlePaint.className} style={titlePaint.style}>
            {title}
          </Heading>
        </Column>
        <Column style={{ verticalAlign: 'top', width: '1%', paddingLeft: px(sizePx[3]), whiteSpace: 'nowrap' }}>
          <ScopeChildren scope={inner}>
            <Badge status={badgeStatus[status]}>{statusLabel}</Badge>
          </ScopeChildren>
        </Column>
      </Row>
      <ScopeChildren scope={inner}>
        {parts.map((part, index) => (
          <div key={index} style={{ paddingTop: px(sizePx[3]) }}>
            {part}
          </div>
        ))}
      </ScopeChildren>
    </Section>
  )
}

/** Props for MotionFacts: its `MotionFact`s. */
export interface MotionFactsProps {
  children?: React.ReactNode
}

/** A motion's facts, wrapping in a row: who moved it, who seconded, when. */
export function MotionFacts(props: MotionFactsProps) {
  // Each fact an inline block, --size-px-5 apart and --size-px-2 between lines.
  return (
    <div style={{ marginBottom: px(-sizePx[2]) }}>
      {React.Children.toArray(props.children).map((fact, index) => (
        <div key={index} style={{ display: 'inline-block', verticalAlign: 'top', marginRight: px(sizePx[5]), marginBottom: px(sizePx[2]) }}>
          {fact}
        </div>
      ))}
    </div>
  )
}

/** Props for MotionFact: its name and value. */
export interface MotionFactProps {
  /** Its name: "Moved by". */
  label: React.ReactNode
  children?: React.ReactNode
}

/** One fact: its name in caps over its value. */
export function MotionFact(props: MotionFactProps) {
  const scope = emailScope(props)
  const paint = painter(scope)
  const label = paint((read) => ({ ...typeStyle('label', read), color: read('--role-muted'), margin: 0 }), typeNarrow('label', paint.light))
  const value = paint((read) => ({ ...typeStyle('bodyUi', read), color: read('--primary12'), margin: 0 }), typeNarrow('bodyUi', paint.light))
  return (
    <>
      <div style={{ paddingBottom: px(sizePx[1]) }}>
        <p className={label.className} style={label.style}>
          {props.label}
        </p>
      </div>
      <p className={value.className} style={value.style}>
        {props.children}
      </p>
    </>
  )
}

/** Props for MotionTally: its rows, the threshold's words and the total. */
export interface MotionTallyProps {
  /** One `MotionTallyRow` per choice. */
  children: React.ReactNode
  /** What it took to pass, under the rows: "Two-thirds of votes cast". */
  threshold?: React.ReactNode
  /** The count the bars measure against. Default: the rows' sum. */
  total?: number
}

/** The tally: each choice's words, count and bar, in one table so the columns line up. */
export function MotionTally(props: MotionTallyProps) {
  const { children, threshold, total: totalProp } = props
  const scope = emailScope(props)
  const total =
    totalProp ??
    React.Children.toArray(children).reduce<number>(
      (sum, child) => sum + (React.isValidElement<{ count?: number }>(child) ? (child.props.count ?? 0) : 0),
      0
    )
  const inner: EmailScope = { ...scope, chain: [...scope.chain] }
  const rows = React.Children.toArray(children).filter(React.isValidElement).length
  tallies.set(inner.chain, { total, locale: scope.lang ?? 'en', rows, seen: 0 })
  const paint = painter(scope)
  const caption = paint((read) => ({ ...typeStyle('caption', read), color: read('--role-muted'), margin: 0 }), typeNarrow('caption', paint.light))
  return (
    <>
      <table role="presentation" cellPadding={0} cellSpacing={0} style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          <ScopeChildren scope={inner}>{children}</ScopeChildren>
        </tbody>
      </table>
      {threshold != null ? (
        <div style={{ paddingTop: px(sizePx[2]) }}>
          <p className={caption.className} style={caption.style}>
            {threshold}
          </p>
        </div>
      ) : null}
    </>
  )
}

/** Props for MotionTallyRow: a choice's words and count. */
export interface MotionTallyRowProps {
  /** The choice: "For". */
  label: React.ReactNode
  /** Its votes. */
  count: number
}

/** A bar's fill on an outlined track: a line and a fill, never a fill alone [D12]. */
const barPaint = (read: Read): React.CSSProperties => ({
  backgroundColor: read('--role-pill'),
  WebkitPrintColorAdjust: 'exact',
  printColorAdjust: 'exact',
}) as React.CSSProperties

/** One choice of the tally: its words, its count, its bar (the count over the total). */
export function MotionTallyRow(props: MotionTallyRowProps) {
  const { label, count } = props
  const scope = emailScope(props)
  const tally = tallies.get(scope.chain) ?? { total: count, locale: scope.lang ?? 'en', rows: 1, seen: 0 }
  const { total, locale } = tally
  // The rows are expanded in order: the first has no space above it, the last none below.
  const index = tally.seen++
  const first = index === 0
  const last = index === tally.rows - 1
  const paint = painter(scope)
  const labelPaint = paint((read) => ({ ...typeStyle('label', read), color: read('--primary12') }), typeNarrow('label', paint.light))
  const countPaint = paint((read) => ({ ...typeStyle('data', read), color: read('--primary12') }), typeNarrow('data', paint.light))
  const track = paint((read) => ({ borderColor: read('--primary12') }))
  const bar = paint(barPaint)
  const ratio = total > 0 ? Math.min(1, count / total) : 0
  // --size-px-2 between rows, --size-px-3 between columns.
  const cell: React.CSSProperties = { paddingTop: px(first ? 0 : sizePx[1]), paddingBottom: px(last ? 0 : sizePx[1]), verticalAlign: 'middle' }
  const bare = { padding: 0, fontSize: 0, lineHeight: 0, msoLineHeightRule: 'exactly' } as React.CSSProperties
  return (
    <tr>
      <td className={labelPaint.className} style={{ ...cell, ...labelPaint.style, whiteSpace: 'nowrap', paddingRight: px(sizePx[3]) }}>
        {label}
      </td>
      <td className={countPaint.className} style={{ ...cell, ...countPaint.style, textAlign: 'right', whiteSpace: 'nowrap', paddingRight: px(sizePx[3]) }}>
        {formatInteger(count, locale)}
      </td>
      <td style={{ ...cell, width: '100%' }}>
        {/* The --size-px-2 track at --border-size-1, filled to the ratio. */}
        <table
          role="presentation"
          cellPadding={0}
          cellSpacing={0}
          className={track.className}
          style={{ ...track.style, width: '100%', tableLayout: 'fixed', borderCollapse: 'separate', borderWidth: px(borderPx[1]), borderStyle: 'solid' }}
        >
          <tbody>
            <tr>
              {ratio > 0 ? (
                <td className={bar.className} style={{ ...bare, ...bar.style, height: px(sizePx[2] - 2 * borderPx[1]), width: `${ratio * 100}%` }}>
                  &nbsp;
                </td>
              ) : null}
              {ratio < 1 ? <td style={{ ...bare, height: px(sizePx[2] - 2 * borderPx[1]) }}>&nbsp;</td> : null}
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
  )
}
