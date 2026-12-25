'use client'

import * as React from 'react'

import { Toggle, type ToggleProps } from '../../actions/toggle'
import { cx } from '../../utils/className'
import { MarkContext } from '../mark/context'
import { NOTE } from './attributes'
import { NoteGoneContext } from './context'
import styles from './margin-notes.module.css'

/*
 * Margin Notes (§12.30): everything that was said of a text at once, each
 * beside its paragraph, in the column an App Layout keeps for a Docked Panel
 * from --fgd-panel-beside-n-above.
 *
 * Implementation (CSS Modules)
 * - Module: margin-notes.module.css; no CVA function: no axes.
 * - States: over (a pointer is on it, or on its words); front (the last one
 *   somebody went into, over the others, its words highlighted). Focus is all
 *   that moves one: a press anywhere in it puts focus there, as Tab to a
 *   control in it does, and the Annotated Text hears of both.
 * - Without a column for them, on a narrow window or outside an App Layout,
 *   neither the notes nor the toggle show.
 * - Scope: none. Container: none; page frame, on the viewport media.
 */

/** Props for MarginNotes: `div` props and its name. */
export type MarginNotesProps = React.ComponentPropsWithRef<'div'> & {
  /** What they are, for a screen reader: "Comments on Section 3". */
  label: string
}

/**
 * What was said of one paragraph, in the column beside the page:
 * MarginNotes one under another. Give a TextDiff one for each such paragraph
 * in its `notes`. Beside a paragraph of your own, put it after the paragraph
 * in an element round both that is `position: relative` and as wide as the
 * text.
 */
export function MarginNotes(props: MarginNotesProps) {
  const { label, className, ...rest } = props
  return <div role="group" aria-label={label} {...rest} data-fgd-margin-notes="" className={cx(styles.notes, className)} />
}

/** Props for MarginNote: `div` props and the mark it is about. */
export type MarginNoteProps = React.ComponentPropsWithRef<'div'> & {
  /** The id of the mark it is about, whose words are highlighted while this is at the front. */
  about: string
}

/**
 * One thing that was said: a Comment, and a control to answer it or to open
 * the rest. It comes to the front as somebody presses it or tabs into it, so
 * one with nothing to press in it can't be brought there by keyboard.
 */
export function MarginNote(props: MarginNoteProps) {
  const { about, className, ...rest } = props
  const { current, over } = React.useContext(MarkContext)
  const gone = React.useContext(NoteGoneContext)
  React.useEffect(() => () => gone?.(about), [gone, about])
  return (
    <div
      tabIndex={-1}
      {...rest}
      {...{ [NOTE]: about }}
      className={cx(styles.note, over.has(about) && styles.over, current.has(about) && styles.front, className)}
    />
  )
}

/** Props for MarginNotesToggle: a Toggle's, less its look, and whether the notes show. */
export type MarginNotesToggleProps = Omit<
  ToggleProps,
  'children' | 'className' | 'defaultPressed' | 'icon' | 'iconOnly' | 'pressed' | 'pressedIcon' | 'variant'
> & {
  className?: string
  /** Whether the notes show: whether the app passes them. */
  pressed: boolean
  /** What it shows, the same pressed and not: "All Comments". */
  children: React.ReactNode
}

/**
 * The button that shows every note and hides them again: a Toggle, there only
 * where there is a column for them. Put it in the `end` of the TextToolbar.
 */
export function MarginNotesToggle(props: MarginNotesToggleProps) {
  const { pressed, className, ...rest } = props
  // Its ✓ comes in the icon's place, not beside it: as wide pressed as not, it moves nothing in a row that is full.
  return <Toggle size="sm" {...rest} icon={pressed ? undefined : 'comment'} pressed={pressed} className={cx(styles.toggle, className)} />
}
