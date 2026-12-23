'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { Field, FieldLabel } from '../../forms/field'
import { Input } from '../../forms/input'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './comments.module.css'

/*
 * Comments (§12.25) [D228]: a discussion on a record: a document under
 * review, an amendment before its vote, an application. A thread of
 * comments, each with its author, time, words and actions (Reply), replies
 * nested one level in on a hairline guide; a composer under it (a labelled
 * multiline Input and its submit Button) that clears once it posts.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: comments.module.css; CVA function `commentThread`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; the composer's Input and Button own theirs; the Button
 *   is `aria-busy` while the app posts.
 * - Parts: base, comment, avatar, main, head, author, time, body, actions,
 *   replies, composer, composerActions.
 */
export const commentThread = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof commentThread>

/** Props for CommentThread: `ul` props and the color axes. */
export type CommentThreadProps = React.ComponentPropsWithRef<'ul'> & {
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
}

/** The comments on a record, oldest first (§12.25). */
export function CommentThread(props: CommentThreadProps) {
  const { primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  return <ul {...rest} {...scope} className={commentThread({ primary, secondary, className })} />
}

/** Props for Comment: who wrote it, when, the words, what to do, and the replies. */
export type CommentProps = Omit<React.ComponentPropsWithRef<'li'>, 'children'> & {
  /** The author's Avatar. Hidden from assistive technology, since the name is beside it (§10.12), so it holds nothing to press. */
  avatar?: React.ReactNode
  /** The author's name. */
  author: React.ReactNode
  /** When, as the app words it: a `<time>` element. */
  time?: React.ReactNode
  /** The comment's words. */
  children: React.ReactNode
  /** What to do with it: a Reply button, a Menu. */
  actions?: React.ReactNode
  /** Its replies: Comments, one level in. */
  replies?: React.ReactNode
}

/** One comment (§12.25). */
export function Comment(props: CommentProps) {
  const { avatar, author, time, children, actions, replies, className, ...rest } = props
  return (
    <li {...rest} className={cx(styles.comment, className)}>
      <span className={styles.avatar} aria-hidden="true">
        {avatar}
      </span>
      <div className={styles.main}>
        <p className={styles.head}>
          <span className={styles.author}>{author}</span>
          {time != null ? <span className={styles.time}>{time}</span> : null}
        </p>
        <div className={styles.body}>{children}</div>
        {actions != null ? <div className={styles.actions}>{actions}</div> : null}
        {replies != null ? <ul className={styles.replies}>{replies}</ul> : null}
      </div>
    </li>
  )
}

/** Props for CommentComposer: its label, the button's words, and the submit handler. */
export type CommentComposerProps = {
  /** The text box's label: "Add a comment". */
  label: React.ReactNode
  /** The button's words: "Post Comment". */
  submitLabel: React.ReactNode
  /** The button's words while the app posts: "Posting…". */
  busyLabel?: React.ReactNode
  /** Called with the words; resolve to clear the box. */
  onSubmit: (text: string) => void | Promise<void>
  /** Rows the box opens with. Default 3. */
  rows?: number
  className?: string
}

/** Writes a comment (§12.25). */
export function CommentComposer(props: CommentComposerProps) {
  const { label, submitLabel, busyLabel, onSubmit, rows = 3, className } = props
  const [text, setText] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  return (
    <form
      className={cx(styles.composer, className)}
      onSubmit={async (event) => {
        event.preventDefault()
        if (text.trim() === '' || busy) return
        setBusy(true)
        const sent = text
        try {
          await onSubmit(sent)
          // Cleared only if it still holds what was sent: words typed while it posted stay.
          setText((current) => (current === sent ? '' : current))
        } finally {
          setBusy(false)
        }
      }}
    >
      <Field>
        <FieldLabel>{label}</FieldLabel>
        <Input multiline rows={rows} value={text} onChange={(event) => setText(event.currentTarget.value)} />
      </Field>
      <div className={styles.composerActions}>
        {/* Focusable while disabled: the box clears as a comment is posted, and the button that posted it keeps focus. */}
        <Button
          type="submit"
          variant="solid"
          size="sm"
          aria-busy={busy || undefined}
          disabled={text.trim() === ''}
          focusableWhenDisabled
        >
          {busy && busyLabel != null ? busyLabel : submitLabel}
        </Button>
      </div>
    </form>
  )
}
