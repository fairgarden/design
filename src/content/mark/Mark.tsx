'use client'

import * as React from 'react'
import { cva } from 'class-variance-authority'

import { VisuallyHidden } from '../../utils/words'
import { MarkContext } from './context'
import { splitMarks, type MarkPiece, type TextMark, type TextPlace } from './marks'
import styles from './mark.module.css'

/*
 * Mark (§12.29) [D279]: words highlighted, for a reader and not by the
 * author: what somebody commented on, what a search found, where a link
 * led. The browser's own `mark` element, in the first HTML.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: mark.module.css; CVA function `mark`.
 * - Axes: `current` → current (the one being read: deeper, and framed);
 *   `starts`, `ends` → the bar at that end of the range. No color axes: the
 *   fill and the bars are the highlight roles, the same whatever the scope's
 *   scales; the words keep their ink.
 * - Defaults: `starts` and `ends` true, `current` false.
 * - States: a mark in an Annotated Text that answers a press (`pressable`):
 *   a pointer over any piece of it → the current fill on every piece
 *   (`over`); pressed → the current look, which is what the press brings
 *   [D271] (`down`).
 * - Parts: base.
 * - Scope: none. Container: none; inline.
 */
export const mark = cva(styles.base, {
  variants: {
    current: { true: styles.current },
    starts: { true: styles.starts },
    ends: { true: styles.ends },
    pressable: { true: styles.pressable },
    over: { true: styles.over },
    down: { true: styles.down },
  },
  defaultVariants: {
    current: false,
    starts: true,
    ends: true,
  },
})

/** Props for Mark: `mark` props, the one being read, and which of its ends the range has. */
export type MarkProps = React.ComponentPropsWithRef<'mark'> & {
  /** The one being read: a deeper yellow, framed. Default `false`. */
  current?: boolean
  /** Whether the range begins here: a bar at the start. `false` for a later piece of a range drawn in several. Default `true`. */
  starts?: boolean
  /** Whether the range ends here: a bar at the end. Default `true`. */
  ends?: boolean
}

/** Highlighted words. For words given by a range, see MarkedText and `splitMarks`. */
export function Mark(props: MarkProps) {
  const { current, starts, ends, className, ...rest } = props
  return <mark {...rest} className={mark({ current, starts, ends, className })} />
}

/** Whether any of these ids is in a set. */
const some = (ids: readonly string[], set: ReadonlySet<string>) => ids.some((id) => set.has(id))

/** One piece of a marked text, by what the text around it says of its marks. */
function Piece({ piece, label }: { piece: MarkPiece; label: React.ReactNode }) {
  const { marks, starts, ends, details, text } = piece
  const { current, over, down, pressable } = React.useContext(MarkContext)
  return (
    <mark
      data-fgd-marks={marks.join(' ')}
      // A tap on it is for the app: Chrome on Android searches for the word under any tap that nothing on the page takes.
      tabIndex={pressable ? -1 : undefined}
      aria-details={details.length > 0 ? details.join(' ') : undefined}
      className={mark({
        current: some(marks, current),
        starts,
        ends,
        pressable,
        over: some(marks, over),
        down: some(marks, down),
      })}
    >
      {starts && label != null && label !== '' ? (
        <VisuallyHidden data-fgd-aside="">
          {label}{' '}
        </VisuallyHidden>
      ) : null}
      {text}
    </mark>
  )
}

/** Props for MarkedText: the text, its marks, and where it is in its paragraph. */
export type MarkedTextProps = TextPlace & {
  /** The words, as the app has them: a paragraph, or a part of one. */
  text: string
  /** What is marked in it. Marks in other paragraphs are passed over. */
  marks: readonly TextMark[]
  /**
   * Read out before each mark, and hidden on screen: "Commented:". Screen
   * readers seldom say that words are marked. `null` leaves it out, where
   * something beside the paragraph says it.
   */
  markLabel: React.ReactNode
}

/** A text with its marks: the words alone, for the element they go in. */
export function MarkedText(props: MarkedTextProps) {
  const { text, marks, markLabel, paragraph, offset, length } = props
  return (
    <>
      {splitMarks(text, marks, { paragraph, offset, length }).map((piece, index) =>
        piece.marks.length === 0 ? (
          <React.Fragment key={index}>{piece.text}</React.Fragment>
        ) : (
          <Piece key={index} piece={piece} label={markLabel} />
        )
      )}
    </>
  )
}
