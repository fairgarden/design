import * as React from 'react'
import { Section } from 'react-email'

import { diffText, type TextDiffRow, type TextDiffSegment } from '../../content/text-diff/diff'
import { emailScope } from '../../utils/email/expand'
import { painter, type Painted } from '../../utils/email/painter'
import { printOnly } from '../../utils/email/print'
import { componentNode, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import type { Words } from '../../utils/words'

/** Props for the email Text Diff: the two texts, the words for a change, the kind and the folds. */
export interface TextDiffProps {
  /** The earlier version. Paragraphs are separated by a blank line; a single line break stays a line break. */
  before: string
  /** The later version. */
  after: string
  /** `inline` (default): a redline. `split`: each changed paragraph as it was and as it becomes, one above the other, each named. */
  kind?: 'inline' | 'split'
  /** `split`: the earlier version's name, before each of its paragraphs: "Bylaws in force". */
  beforeLabel?: React.ReactNode
  /** `split`: the later version's name: "As amended". */
  afterLabel?: React.ReactNode
  /** The word for a deletion, shown struck through in the key above the text: "Deleted". */
  deletedLabel: React.ReactNode
  /** The word for an insertion, double-underlined in the key: "Inserted". */
  insertedLabel: React.ReactNode
  /** How many unchanged paragraphs stay on each side of a change; longer unchanged stretches are left out for a line saying how many. Default: none are. */
  context?: number
  /** The line in place of a left-out stretch: "12 unchanged paragraphs", from a function given the count. */
  unchangedLabel?: Words<[count: number]>
  /** Primary Radix scale: the text and the rules. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: unused; an insertion's line is `--role-success-text`, whatever the scale. Never defaulted. */
  secondary?: RadixScale
}

type Side = 'both' | 'before' | 'after'

interface Paints {
  paragraph: Painted
  deleted: Painted
  inserted: Painted
  label: Painted
  caption: Painted
  fold: Painted
  rule: Painted
}

/** text-diff.module.css `.deleted`: the muted ink, struck through at --border-size-1-5 in --role-danger-text. */
const deletedStyle = (read: Read): React.CSSProperties => ({
  color: read('--role-muted'),
  textDecorationLine: 'line-through',
  textDecorationThickness: px(borderPx['1-5']),
  textDecorationColor: read('--role-danger-text'),
})

/** `.inserted`: the ink, double-underlined at --border-size-1 in --role-success-text, 0.15em below. */
const insertedStyle = (read: Read): React.CSSProperties => ({
  color: read('--primary12'),
  textDecorationLine: 'underline',
  textDecorationStyle: 'double',
  textDecorationThickness: px(borderPx[1]),
  textDecorationColor: read('--role-success-text'),
  textDecorationSkipInk: 'none',
  textUnderlineOffset: '0.15em',
} as React.CSSProperties)

function Segments({ segments, side, paints }: { segments: readonly TextDiffSegment[]; side: Side; paints: Paints }) {
  return segments.map((segment, index) => {
    if (segment.type === 'equal') return <React.Fragment key={index}>{segment.text}</React.Fragment>
    if (segment.type === 'deleted') {
      if (side === 'after') return null
      // A deletion its replacement follows at once keeps --size-px-1 before it.
      const replaced = side === 'both' && segments[index + 1]?.type === 'inserted'
      return (
        <del key={index} className={paints.deleted.className} style={{ ...paints.deleted.style, ...(replaced ? { marginRight: px(sizePx[1]) } : null) }}>
          {segment.text}
        </del>
      )
    }
    return side === 'before' ? null : (
      <ins key={index} className={paints.inserted.className} style={paints.inserted.style}>
        {segment.text}
      </ins>
    )
  })
}

/** One version of a row, or nothing where that version lacks the paragraph. */
function paragraph(row: TextDiffRow, side: Side, paints: Paints, key?: React.Key) {
  const p = (children: React.ReactNode) => (
    <p key={key} className={paints.paragraph.className} style={paints.paragraph.style}>
      {children}
    </p>
  )
  if (row.type === 'equal') return p(row.text)
  if (row.type === 'changed') return p(<Segments segments={row.segments} side={side} paints={paints} />)
  if (row.type === 'deleted') {
    return side === 'after' ? null : p(<del className={paints.deleted.className} style={paints.deleted.style}>{row.text}</del>)
  }
  return side === 'before' ? null : p(<ins className={paints.inserted.className} style={paints.inserted.style}>{row.text}</ins>)
}

type Block = { type: 'rows'; rows: TextDiffRow[] } | { type: 'fold'; rows: TextDiffRow[] }

/** The rows in order, unchanged stretches beyond `context` of every change gathered into folds of two or more (as the web's). */
function blocks(rows: readonly TextDiffRow[], context: number | undefined): Block[] {
  if (context == null) return [{ type: 'rows', rows: [...rows] }]
  const reach = Math.max(0, Math.floor(context))
  const changed = rows.flatMap((row, index) => (row.type === 'equal' ? [] : [index]))
  const near = (index: number) => changed.some((at) => Math.abs(at - index) <= reach)
  const result: Block[] = []
  let run: TextDiffRow[] = []
  const push = (row: TextDiffRow) => {
    const last = result[result.length - 1]
    if (last?.type === 'rows') last.rows.push(row)
    else result.push({ type: 'rows', rows: [row] })
  }
  const flush = () => {
    if (run.length >= 2) result.push({ type: 'fold', rows: run })
    else if (run.length === 1) push(run[0])
    run = []
  }
  rows.forEach((row, index) => {
    if (row.type === 'equal' && !near(index)) run.push(row)
    else {
      flush()
      push(row)
    }
  })
  flush()
  return result
}

/**
 * Text Diff (§12.23) in email: a proposed amendment's redline in the notice
 * that asks members to review it. Deletions are struck through and
 * insertions double-underlined, in one ink, as on the web; a client that
 * drops the underline's style (Gmail) draws it single, still unlike a
 * strike. Laid out as the web's baseline (an email is never 768 px wide):
 * `split` sets each changed paragraph's two versions one above the other,
 * each named, under hairlines.
 *
 * What differs: email has no visually hidden text, so the words for a
 * change aren't read before each one; they head the text as a key instead,
 * each in its own mark. A fold can't open: a left-out stretch is a line
 * saying how many paragraphs it holds, between hairlines, and prints as its
 * paragraphs, as the web's folds print open.
 */
export function TextDiff(props: TextDiffProps) {
  const { before, after, kind = 'inline', beforeLabel, afterLabel, deletedLabel, insertedLabel, context, unchangedLabel, primary, secondary } = props
  const scope = emailScope(props)
  const paint = painter(scope, componentNode(scope, { primary, secondary }))
  const split = kind === 'split'

  const body = (read: Read): React.CSSProperties =>
    ({ ...typeStyle('body', read), color: read('--primary12'), margin: 0, whiteSpace: 'pre-line', overflowWrap: 'break-word' }) as React.CSSProperties
  const paints: Paints = {
    paragraph: paint(body, typeNarrow('body', paint.light)),
    deleted: paint(deletedStyle),
    inserted: paint(insertedStyle),
    label: paint((read) => ({ ...typeStyle('label', read), color: read('--role-muted'), margin: 0 }), typeNarrow('label', paint.light)),
    caption: paint((read) => ({ ...typeStyle('caption', read), color: read('--role-muted'), margin: 0 }), typeNarrow('caption', paint.light)),
    // A left-out stretch's line, between hairlines; print shows its paragraphs instead.
    fold: paint(
      (read) => ({
        ...typeStyle('caption', read),
        color: read('--role-muted'),
        margin: 0,
        borderTopColor: read('--role-rule'),
        borderBottomColor: read('--role-rule'),
        ...(read.mode === 'print' ? { display: 'none' } : null),
      }),
      typeNarrow('caption', paint.light)
    ),
    rule: paint((read) => ({ borderTopColor: read('--role-rule') })),
  }
  const ruled = (first: boolean): React.CSSProperties =>
    first ? {} : { ...paints.rule.style, borderTopWidth: px(borderPx[1]), borderTopStyle: 'solid' }

  // A row of the inline kind is its paragraph, --size-px-3 below the one before; of the split kind, its versions under a hairline.
  const row = (item: TextDiffRow, index: number, first: boolean) => {
    if (!split) {
      return (
        <div key={index} style={first ? undefined : { paddingTop: px(sizePx[3]) }}>
          {paragraph(item, 'both', paints)}
        </div>
      )
    }
    const cells = (['before', 'after'] as const).filter((side) => (side === 'before' ? item.type !== 'inserted' : item.type !== 'deleted'))
    return (
      <div key={index} className={first ? undefined : paints.rule.className} style={{ padding: `${px(sizePx[3])} 0`, ...ruled(first) }}>
        {cells.map((side, at) => (
          <div key={side} style={at > 0 ? { paddingTop: px(sizePx['2-5']) } : undefined}>
            <div style={{ paddingBottom: px(sizePx[1]) }}>
              <p className={paints.label.className} style={paints.label.style}>
                {side === 'before' ? beforeLabel : afterLabel}
              </p>
            </div>
            {paragraph(item, side, paints)}
          </div>
        ))}
      </div>
    )
  }

  let first = true
  const content = blocks(diffText(before, after), context).map((block, index) => {
    if (block.type === 'rows') {
      return block.rows.map((item, at) => {
        const node = row(item, index * 1000 + at, first)
        first = false
        return node
      })
    }
    const count = block.rows.length
    const words = typeof unchangedLabel === 'function' ? unchangedLabel(count) : unchangedLabel
    const top = first
    first = false
    return (
      <div key={index} style={top ? undefined : { paddingTop: px(sizePx[3]) }}>
        <p
          className={paints.fold.className}
          style={{ ...paints.fold.style, padding: `${px(sizePx[2])} 0`, borderTopWidth: px(borderPx[1]), borderTopStyle: 'solid', borderBottomWidth: px(borderPx[1]), borderBottomStyle: 'solid' }}
        >
          {words}
        </p>
        {printOnly(scope, {
          display: 'block',
          as: 'div',
          children: block.rows.map((item, at) => row(item, at, at === 0)),
        })}
      </div>
    )
  })

  return (
    <Section style={{ width: '100%' }}>
      <p data-diff-key="" className={paints.caption.className} style={{ ...paints.caption.style, paddingBottom: px(sizePx[3]) }}>
        <del className={paints.deleted.className} style={paints.deleted.style}>
          {deletedLabel}
        </del>
        <span style={{ display: 'inline-block', width: px(sizePx[3]) }}> </span>
        <ins className={paints.inserted.className} style={paints.inserted.style}>
          {insertedLabel}
        </ins>
      </p>
      {content}
    </Section>
  )
}
