'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '../../disclosure/collapsible'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, VisuallyHidden, type Words } from '../../utils/words'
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
 * Implementation (CSS Modules + CVA)
 * - Module: text-diff.module.css; CVA function `textDiff`.
 * - Axes: `kind` → inline | split; `primary`, `secondary` → scales module
 *   classes.
 * - Compound variants: none.
 * - Defaults: `kind: inline`; color axes: none.
 * - Color fallback: inherits the scope.
 * - States: static; a fold is a Collapsible (§10.13), which owns its states.
 * - Parts: base, head and heading (the split kind's column labels, wide
 *   only), paragraph, row and cell (split), cellLabel, cellEmpty, deleted
 *   (`del`; `replaced` when its insertion follows at once), inserted
 *   (`ins`), fold (Collapsible root), foldPanel.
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

/** The two Text Diff builds (§12.23). */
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

/** Props for Text Diff: `div` props, the two texts, the words for a change, the kind and the folds. */
export type TextDiffProps = Omit<React.ComponentPropsWithRef<'div'>, 'children'> &
  TextDiffKindProps &
  TextDiffFoldProps & {
    /** The earlier version. Paragraphs are separated by a blank line; a single line break stays a line break. */
    before: string
    /** The later version. */
    after: string
    /** Read out before each deletion, and hidden on screen: "Deleted:". */
    deletedLabel: React.ReactNode
    /** Read out before each insertion: "Inserted:". */
    insertedLabel: React.ReactNode
    /** Primary Radix scale: the text and the rules. Never defaulted; omitted, it inherits the scope [D133]. */
    primary?: TextDiffVariants['primary']
    /** Secondary Radix scale: a fold's hover underline (`--role-accent`). The marks don't take it: an insertion's line is `--role-success-text`. Never defaulted. */
    secondary?: TextDiffVariants['secondary']
  }

type Side = 'both' | 'before' | 'after'

interface Marks {
  deletedLabel: React.ReactNode
  insertedLabel: React.ReactNode
}

function Deleted({ marks, replaced = false, children }: { marks: Marks; replaced?: boolean; children: React.ReactNode }) {
  return (
    <del className={replaced ? cx(styles.deleted, styles.replaced) : styles.deleted}>
      <VisuallyHidden>
        {marks.deletedLabel}{' '}
      </VisuallyHidden>
      {children}
    </del>
  )
}

function Inserted({ marks, children }: { marks: Marks; children: React.ReactNode }) {
  return (
    <ins className={styles.inserted}>
      <VisuallyHidden>
        {marks.insertedLabel}{' '}
      </VisuallyHidden>
      {children}
    </ins>
  )
}

function Segments({ segments, side, marks }: { segments: readonly TextDiffSegment[]; side: Side; marks: Marks }) {
  return segments.map((segment, index) => {
    if (segment.type === 'equal') return <React.Fragment key={index}>{segment.text}</React.Fragment>
    if (segment.type === 'deleted') {
      // Followed by its replacement, which the comparison runs straight on.
      const replaced = side === 'both' && segments[index + 1]?.type === 'inserted'
      return side === 'after' ? null : (
        <Deleted key={index} marks={marks} replaced={replaced}>
          {segment.text}
        </Deleted>
      )
    }
    return side === 'before' ? null : (
      <Inserted key={index} marks={marks}>
        {segment.text}
      </Inserted>
    )
  })
}

/** One version of a row, or nothing when that version lacks the paragraph. */
function Paragraph({ row, side, marks }: { row: TextDiffRow; side: Side; marks: Marks }) {
  if (row.type === 'equal') return <p className={styles.paragraph}>{row.text}</p>
  if (row.type === 'changed') {
    return (
      <p className={styles.paragraph}>
        <Segments segments={row.segments} side={side} marks={marks} />
      </p>
    )
  }
  if (row.type === 'deleted') {
    return side === 'after' ? null : (
      <p className={styles.paragraph}>
        <Deleted marks={marks}>{row.text}</Deleted>
      </p>
    )
  }
  return side === 'before' ? null : (
    <p className={styles.paragraph}>
      <Inserted marks={marks}>{row.text}</Inserted>
    </p>
  )
}

interface Labels {
  before: React.ReactNode
  after: React.ReactNode
}

function Row({ row, split, labels, marks }: { row: TextDiffRow; split: boolean; labels: Labels; marks: Marks }) {
  if (!split) return <Paragraph row={row} side="both" marks={marks} />
  const cell = (side: 'before' | 'after') => {
    const present = side === 'before' ? row.type !== 'inserted' : row.type !== 'deleted'
    if (!present) return <div className={cx(styles.cell, styles.cellEmpty)} aria-hidden="true" />
    return (
      <div className={styles.cell}>
        <span className={styles.cellLabel}>{side === 'before' ? labels.before : labels.after}</span>
        <Paragraph row={row} side={side} marks={marks} />
      </div>
    )
  }
  return (
    <div className={styles.row}>
      {cell('before')}
      {cell('after')}
    </div>
  )
}

type Block = { type: 'rows'; rows: TextDiffRow[] } | { type: 'fold'; rows: TextDiffRow[] }

/** The rows in order, with unchanged stretches beyond `context` of every change gathered into folds of two or more. */
function blocks(rows: readonly TextDiffRow[], context: number | undefined): Block[] {
  if (context == null) return [{ type: 'rows', rows: [...rows] }]
  const reach = Math.max(0, Math.floor(context))
  const changed = rows.flatMap((row, index) => (row.type === 'equal' ? [] : [index]))
  const near = (index: number) => changed.some((at) => Math.abs(at - index) <= reach)
  const result: Block[] = []
  let run: TextDiffRow[] = []
  const flushRun = () => {
    if (run.length >= 2) result.push({ type: 'fold', rows: run })
    else if (run.length === 1) push(run[0])
    run = []
  }
  const push = (row: TextDiffRow) => {
    const last = result[result.length - 1]
    if (last?.type === 'rows') last.rows.push(row)
    else result.push({ type: 'rows', rows: [row] })
  }
  rows.forEach((row, index) => {
    if (row.type === 'equal' && !near(index)) {
      run.push(row)
      return
    }
    flushRun()
    push(row)
  })
  flushRun()
  return result
}

/**
 * Two versions of a text compared paragraph by paragraph and word by word
 * (§12.23): a redline inline, or the two versions side by side. Long
 * unchanged stretches can fold. `diffText` gives the same comparison as
 * data.
 */
export function TextDiff(props: TextDiffProps) {
  const {
    before,
    after,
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
  const rows = React.useMemo(() => diffText(before, after), [before, after])
  const split = kind === 'split'
  const marks: Marks = { deletedLabel, insertedLabel }
  const labels: Labels = { before: beforeLabel, after: afterLabel }
  const renderRows = (list: readonly TextDiffRow[]) =>
    list.map((row, index) => <Row key={index} row={row} split={split} labels={labels} marks={marks} />)

  return (
    <div {...rest} {...scope} className={textDiff({ kind, primary, secondary, className })}>
      {split ? (
        <div className={styles.head} aria-hidden="true">
          <span className={styles.heading}>{beforeLabel}</span>
          <span className={styles.heading}>{afterLabel}</span>
        </div>
      ) : null}
      {blocks(rows, context).map((block, index) => {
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
