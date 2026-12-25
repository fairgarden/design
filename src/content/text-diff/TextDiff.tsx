'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '../../disclosure/collapsible'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, VisuallyHidden, type Words } from '../../utils/words'
import { textAside, textParagraph, textSource } from '../annotated-text/attributes'
import { MarkedText, type MarkSide, type TextMark } from '../mark'
import { diffText, type TextDiffRow, type TextDiffSegment } from './diff'
import styles from './text-diff.module.css'

/*
 * Text Diff (§12.23) [D215]: what changed between two versions of a text,
 * as a redline. A proposed amendment against the bylaws in force, a policy's
 * revision, a motion as moved and as amended. Deletions are struck through
 * and insertions double-underlined, so a change reads in one ink, in print
 * and under forced colors, and an insertion never passes for a link. The two
 * lines are named by meaning, never by hue: --role-danger-text and
 * --role-success-text, the same whatever the scope's scales [D270].
 *
 * People can say something about its words [D282]: `marks` highlights what
 * they did (Mark, §12.29), `asides` is a place beside each paragraph for the
 * way to do it, and `source` lets an Annotated Text (§12.30) hand over the
 * words somebody selects.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: text-diff.module.css; CVA function `textDiff`.
 * - Axes: `kind` → inline | split; `primary`, `secondary` → scales module
 *   classes.
 * - Compound variants: none.
 * - Defaults: `kind: inline`; color axes: none.
 * - Color fallback: inherits the scope.
 * - States: static; a fold is a Collapsible (§10.13), which owns its states.
 * - Parts: base, head and heading (the split kind's column labels, wide
 *   only), place (a paragraph and what is beside it) and aside, paragraph,
 *   row and cell (split), cellLabel, cellEmpty, deleted (`del`; `replaced`
 *   when its insertion follows at once, `markRunsOn` when a mark goes on into
 *   that), inserted (`ins`), fold (Collapsible
 *   root), foldPanel.
 * - Scope: none.
 * - Container: `base` is the inline-size container. Baseline: one column,
 *   each split row's two versions one above the other, each named. From
 *   768 px of container the split kind sets them side by side under a
 *   head of column labels [D163].
 */
export const textDiff = cva(styles.base, {
  variants: {
    kind: {
      inline: styles.inline,
      split: styles.split,
    },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    kind: 'inline',
  },
})

type TextDiffVariants = VariantProps<typeof textDiff>

/** The two Text Diff builds. */
export type TextDiffKind = 'inline' | 'split'

type TextDiffKindProps =
  | {
      /**
       * `inline` (default): one text, each deletion struck through just
       * before its insertion, double-underlined: a redline. `split`: the two
       * versions side by side, a paragraph to a row, so a reader can follow
       * either one; one above the other below 768 px of container.
       */
      kind: TextDiffKind
      /** The earlier version's name, over its column and before each of its paragraphs below 768 px: "Bylaws in force". */
      beforeLabel: React.ReactNode
      /** The later version's name: "As amended". */
      afterLabel: React.ReactNode
    }
  | { kind?: 'inline'; beforeLabel?: React.ReactNode; afterLabel?: React.ReactNode }

type TextDiffFoldProps =
  | {
      /**
       * How many unchanged paragraphs stay in view on each side of a
       * change; longer unchanged stretches fold behind a disclosure, which
       * the browser's find in page also opens. Folds print open. Default:
       * nothing folds.
       */
      context: number | undefined
      /** A fold's label: "Show 12 unchanged paragraphs", from a function given the count. */
      unchangedLabel: Words<[count: number]>
      /** The label of an open fold, when it should differ: "Hide 12 unchanged paragraphs". */
      unchangedOpenLabel?: Words<[count: number]>
    }
  | {
      context?: undefined
      unchangedLabel?: Words<[count: number]>
      unchangedOpenLabel?: Words<[count: number]>
    }

type TextDiffTextProps =
  | {
      /** The earlier version. Paragraphs are separated by a blank line; a single line break stays a line break. */
      before: string
      /** The later version. */
      after: string
      rows?: undefined
    }
  | {
      /**
       * The comparison itself, in place of `before` and `after`: what
       * `diffText` gave, on a server say, whole or in part. The numbers of
       * `marks` and `asides` are then the app's own.
       */
      rows: readonly TextDiffRow[]
      before?: undefined
      after?: undefined
    }

type TextDiffMarkProps =
  | {
      /**
       * Words to highlight, such as those somebody commented on. A mark's
       * paragraphs are the rows of the comparison, from 0, and its `from`
       * and `to` count the characters of `rowText`. A marked paragraph
       * doesn't fold.
       */
      marks: readonly TextMark[] | undefined
      /** Read out before each mark, and hidden on screen: "Commented:". `null` leaves it out, where an aside says it. */
      markLabel: React.ReactNode
    }
  | { marks?: undefined; markLabel?: React.ReactNode }

/** Props for Text Diff: `div` props, the two texts or their comparison, the words for a change, the kind, the folds, and what people say of it. */
export type TextDiffProps = Omit<React.ComponentPropsWithRef<'div'>, 'children'> &
  TextDiffTextProps &
  TextDiffKindProps &
  TextDiffFoldProps &
  TextDiffMarkProps & {
    /**
     * What stands beside each paragraph, at its end and by its number: a
     * control, and under it how many comments there are. Several go in a
     * Fragment, and stand one under another. A list and not a function, so a
     * server can pass it. With one, every paragraph has the room, so no line
     * breaks elsewhere when something comes: `--fgd-text-diff-aside`, 52 px
     * unless you set it, of which an App Layout's margin holds what it can.
     * It is no part of the text, and doesn't print.
     */
    asides?: readonly React.ReactNode[]
    /**
     * What was said of each paragraph, by its number, for the column beside
     * the page: a `MarginNotes`, or nothing where nobody said anything. Pass
     * them while somebody wants to see them all. They take no room from the
     * words and don't print.
     */
    notes?: readonly React.ReactNode[]
    /** Gives each paragraph an `id` to link to: `changes` makes `changes-1` and on. */
    rowIdPrefix?: string
    /**
     * What the app knows the text by. An Annotated Text around it then finds
     * the words somebody selects, in the `inline` kind.
     */
    source?: string
    /** Read out before each deletion, and hidden on screen: "Deleted:". */
    deletedLabel: React.ReactNode
    /** Read out before each insertion: "Inserted:". */
    insertedLabel: React.ReactNode
    /** Primary Radix scale: the text and the rules. Never defaulted; omitted, it inherits the scope. */
    primary?: TextDiffVariants['primary']
    /** Secondary Radix scale: a fold's hover underline (`--role-accent`). The marks don't take it: an insertion's line is `--role-success-text`. Never defaulted. */
    secondary?: TextDiffVariants['secondary']
  }

type Side = 'both' | MarkSide

/** What every row is drawn with. */
interface Drawing {
  deletedLabel: React.ReactNode
  insertedLabel: React.ReactNode
  marks: readonly TextMark[]
  markLabel: React.ReactNode
}

interface DeletedProps {
  drawing: Drawing
  /** Its insertion follows at once. */
  replaced: boolean
  /** A mark runs on from it into that. */
  markRunsOn: boolean
  children: React.ReactNode
}

function Deleted({ drawing, replaced, markRunsOn, children }: DeletedProps) {
  return (
    <del className={cx(styles.deleted, replaced && styles.replaced, replaced && markRunsOn && styles.markRunsOn)}>
      <VisuallyHidden {...textAside()}>
        {drawing.deletedLabel}{' '}
      </VisuallyHidden>
      {children}
    </del>
  )
}

function Inserted({ drawing, children }: { drawing: Drawing; children: React.ReactNode }) {
  return (
    <ins className={styles.inserted}>
      <VisuallyHidden {...textAside()}>
        {drawing.insertedLabel}{' '}
      </VisuallyHidden>
      {children}
    </ins>
  )
}

/** What a version lacks of a row's words. */
const LACKS = { before: 'inserted', after: 'deleted' } as const

/** The version a mark is of in one paragraph, if it is of one. Read from whatever is there: what an app stored can be anything. */
const sideOf = ({ side, first }: TextMark, index: number): MarkSide | undefined => {
  const one: unknown = Array.isArray(side) ? side[index - first] : side
  return one === 'before' || one === 'after' ? one : undefined
}

/** Whether a mark is of the version that lacks these words. */
const passesOver = (mark: TextMark, index: number, type: TextDiffSegment['type']) => {
  const of = sideOf(mark, index)
  return of !== undefined && type === LACKS[of]
}

const segmentsOf = (row: TextDiffRow): readonly TextDiffSegment[] => (row.type === 'changed' ? row.segments : [row])

/**
 * The marks as they are drawn: one that is of one version, all along or in
 * some paragraph, begins at the first of its own words and ends at the last,
 * in whichever paragraph those are, so its bars are there and it is named
 * once. One with no words of its own is not drawn.
 */
function drawnMarks(marks: readonly TextMark[], rows: readonly TextDiffRow[]): readonly TextMark[] {
  return marks.flatMap((mark) => {
    const paragraphs = rows.slice(Math.max(0, mark.first), Math.max(0, mark.last + 1)).map((row, at) => ({ row, index: Math.max(0, mark.first) + at }))
    if (paragraphs.every(({ index }) => sideOf(mark, index) === undefined)) return [mark]
    let [start, end]: ({ index: number; at: number } | undefined)[] = []
    for (const { row, index } of paragraphs) {
      const [from, to] = [index === mark.first ? (mark.from ?? 0) : 0, index === mark.last ? (mark.to ?? Infinity) : Infinity]
      let seen = 0
      for (const { type, text } of segmentsOf(row)) {
        const [one, other] = [Math.max(from, seen), Math.min(to, seen + text.length)]
        seen += text.length
        if (one >= other || passesOver(mark, index, type)) continue
        start ??= { index, at: one }
        end = { index, at: other }
      }
    }
    if (!start || !end) return []
    const side = Array.isArray(mark.side) ? mark.side.slice(start.index - mark.first) : mark.side
    return [{ ...mark, side, first: start.index, last: end.index, from: start.at, to: end.at }]
  })
}

/** The marks of one version of a row, in its own column: it lacks some of the row's characters, so the rest are counted again, and what is of the other version is not in it. */
function sideMarks(marks: readonly TextMark[], segments: readonly TextDiffSegment[], side: Side, index: number): readonly TextMark[] {
  if (side === 'both') return marks
  const counted = (to: number) => {
    let [seen, count] = [0, 0]
    for (const { type, text } of segments) {
      if (type !== LACKS[side]) count += Math.min(Math.max(to - seen, 0), text.length)
      seen += text.length
    }
    return count
  }
  return marks
    .filter((mark) => (sideOf(mark, index) ?? side) === side)
    .map((mark) => ({
      ...mark,
      from: mark.first === index ? counted(mark.from ?? 0) : mark.from,
      to: mark.last === index && mark.to !== undefined ? counted(mark.to) : mark.to,
    }))
}

/** Whether a mark is on the characters at both sides of one place in a paragraph. */
const runsOn = (marks: readonly TextMark[], index: number, at: number) =>
  marks.some(
    ({ first, last, from = 0, to = Infinity }) =>
      (first < index || (first === index && from < at)) && (last > index || (last === index && to > at))
  )

/** A row's words on one side, each change as `del` or `ins`, with what is marked in them. */
function Segments({ segments, index, side, drawing }: { segments: readonly TextDiffSegment[]; index: number; side: Side; drawing: Drawing }) {
  const marks = sideMarks(drawing.marks, segments, side, index)
  const seen = segments.filter(({ type }) => side === 'both' || type !== LACKS[side])
  const length = seen.reduce((sum, { text }) => sum + text.length, 0)
  let offset = 0
  return seen.map((segment, at) => {
    const { type, text } = segment
    // Struck words aren't in a mark of what is there now, nor new ones in one of what was.
    const on = marks.filter((mark) => !passesOver(mark, index, type))
    const words = <MarkedText key={at} text={text} marks={on} markLabel={drawing.markLabel} paragraph={index} offset={offset} length={length} />
    offset += text.length
    const markRunsOn = runsOn(
      on.filter((mark) => sideOf(mark, index) === undefined),
      index,
      offset
    )
    if (type === 'equal') return words
    if (type === 'inserted') {
      return (
        <Inserted key={at} drawing={drawing}>
          {words}
        </Inserted>
      )
    }
    return (
      // Followed by its replacement, which the comparison runs straight on.
      <Deleted key={at} drawing={drawing} replaced={side === 'both' && seen[at + 1]?.type === 'inserted'} markRunsOn={markRunsOn}>
        {words}
      </Deleted>
    )
  })
}

/** One version of a row, or nothing when that version lacks the paragraph. */
function Paragraph({ row, index, side, drawing, id }: { row: TextDiffRow; index: number; side: Side; drawing: Drawing; id?: string }) {
  if ((row.type === 'deleted' && side === 'after') || (row.type === 'inserted' && side === 'before')) return null
  return (
    // Its number is for whoever finds selected words in it: one side of a split row has only some of them.
    <p id={id} className={styles.paragraph} {...(side === 'both' ? textParagraph(index) : null)}>
      <Segments segments={segmentsOf(row)} index={index} side={side} drawing={drawing} />
    </p>
  )
}

interface Labels {
  before: React.ReactNode
  after: React.ReactNode
}

interface RowProps {
  row: TextDiffRow
  index: number
  split: boolean
  labels: Labels
  drawing: Drawing
  id?: string
}

function Row({ row, index, split, labels, drawing, id }: RowProps) {
  if (!split) return <Paragraph id={id} row={row} index={index} side="both" drawing={drawing} />
  const cell = (side: 'before' | 'after') => {
    const present = side === 'before' ? row.type !== 'inserted' : row.type !== 'deleted'
    if (!present) return <div className={cx(styles.cell, styles.cellEmpty)} aria-hidden="true" />
    return (
      <div className={styles.cell}>
        <span className={styles.cellLabel}>{side === 'before' ? labels.before : labels.after}</span>
        <Paragraph row={row} index={index} side={side} drawing={drawing} />
      </div>
    )
  }
  return (
    <div id={id} className={styles.row}>
      {cell('before')}
      {cell('after')}
    </div>
  )
}

/** A row and its number in the comparison. */
interface Numbered {
  row: TextDiffRow
  index: number
}

type Block = { type: 'rows' | 'fold'; rows: Numbered[] }

/** The rows in order, with unchanged stretches beyond `context` of every change, and of every mark, gathered into folds of two or more. */
function blocks(all: readonly TextDiffRow[], context: number | undefined, marks: readonly TextMark[]): Block[] {
  const rows = all.map((row, index) => ({ row, index }))
  if (context == null) return [{ type: 'rows', rows }]
  const reach = Math.max(0, Math.floor(context))
  const kept = rows.flatMap(({ row, index }) =>
    row.type !== 'equal' || marks.some(({ first, last }) => first <= index && index <= last) ? [index] : []
  )
  const near = (index: number) => kept.some((at) => Math.abs(at - index) <= reach)
  const result: Block[] = []
  let run: Numbered[] = []
  const flushRun = () => {
    if (run.length >= 2) result.push({ type: 'fold', rows: run })
    else if (run.length === 1) push(run[0])
    run = []
  }
  const push = (row: Numbered) => {
    const last = result[result.length - 1]
    if (last?.type === 'rows') last.rows.push(row)
    else result.push({ type: 'rows', rows: [row] })
  }
  for (const one of rows) {
    if (!near(one.index)) {
      run.push(one)
      continue
    }
    flushRun()
    push(one)
  }
  flushRun()
  return result
}

const NONE: readonly TextMark[] = []

/**
 * Two versions of a text compared paragraph by paragraph and word by word: a redline inline, or the two versions side by side. Long
 * unchanged stretches can fold. `diffText` gives the same comparison as
 * data.
 */
export function TextDiff(props: TextDiffProps) {
  const {
    before = '',
    after = '',
    rows: compared,
    marks: given = NONE,
    markLabel,
    asides,
    notes,
    rowIdPrefix,
    source,
    kind,
    beforeLabel,
    afterLabel,
    deletedLabel,
    insertedLabel,
    context,
    unchangedLabel,
    unchangedOpenLabel,
    primary,
    secondary,
    className,
    ...rest
  } = props
  const scope = useScopeAttributes()
  const rows = React.useMemo(() => compared ?? diffText(before, after), [compared, before, after])
  const marks = drawnMarks(given, rows)
  const split = kind === 'split'
  const drawing: Drawing = { deletedLabel, insertedLabel, marks, markLabel }
  const labels: Labels = { before: beforeLabel, after: afterLabel }
  const renderRows = (list: readonly Numbered[]) =>
    list.map(({ row, index }) => {
      const id = rowIdPrefix === undefined ? undefined : `${rowIdPrefix}-${index + 1}`
      const drawn = { row, index, split, labels, drawing }
      if (asides === undefined && notes === undefined) return <Row key={index} {...drawn} id={id} />
      return (
        <div key={index} id={id} className={styles.place}>
          <Row {...drawn} />
          {asides === undefined ? null : <div className={styles.aside}>{asides[index]}</div>}
          {notes?.[index]}
        </div>
      )
    })

  return (
    <div
      {...rest}
      {...scope}
      {...(source === undefined || split ? null : textSource(source))}
      className={textDiff({ kind, primary, secondary, className: cx(asides !== undefined && styles.withAsides, className) })}
    >
      {split ? (
        <div className={styles.head} aria-hidden="true">
          <span className={styles.heading}>{beforeLabel}</span>
          <span className={styles.heading}>{afterLabel}</span>
        </div>
      ) : null}
      {blocks(rows, context, marks).map((block, index) => {
        if (block.type === 'rows') return <React.Fragment key={index}>{renderRows(block.rows)}</React.Fragment>
        const count = block.rows.length
        return (
          <Collapsible key={index} className={styles.fold}>
            <CollapsibleTrigger
              openLabel={unchangedOpenLabel == null ? undefined : say(unchangedOpenLabel, count)}
            >
              {say(unchangedLabel, count)}
            </CollapsibleTrigger>
            <CollapsiblePanel className={styles.foldPanel}>{renderRows(block.rows)}</CollapsiblePanel>
          </Collapsible>
        )
      })}
    </div>
  )
}
