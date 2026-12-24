'use client'

import * as React from 'react'
import { useFormStatus } from 'react-dom'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { dangerScale, Field, FieldError, FieldLabel } from '../../forms/field'
import { Input } from '../../forms/input'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'
import { answerComments, begunComment, keepComment, keepUntilPosted, listenForWords, sendComment, spokenFor, type Sent } from './kept'
import styles from './comments.module.css'

/*
 * Comments (§12.25) [D228]: a discussion on a record: a document under
 * review, an amendment before its vote, an application. A thread of
 * comments, each with its author, time, words and actions (Reply), replies
 * nested one level in on a hairline guide; a composer under it (a labelled
 * multiline Input and its submit Button) that clears once it posts. With an
 * `action` the composer is an ordinary form, which posts without JavaScript.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: comments.module.css; CVA function `commentThread`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; the composer's Input and Button own theirs; the Button
 *   is `aria-busy` while the app posts.
 * - Parts: base, comment, withAvatar, avatar, main, head, author, time, body,
 *   actions, replies, form, composerForm, composer, composerActions.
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

/** Props for Comment: who wrote it, when, the words, what to do, the replies and a form under them. */
export type CommentProps = Omit<React.ComponentPropsWithRef<'li'>, 'children'> & {
  /**
   * The author's Avatar. Hidden from assistive technology, since the name is
   * beside it (§10.12), so it holds nothing to press. Without one the words
   * take its column too: give one to every comment of a thread, or to none.
   */
  avatar?: React.ReactNode
  /** The author's name. */
  author: React.ReactNode
  /** When, as the app words it: a `<time>` element. */
  time?: React.ReactNode
  /** The comment's words. */
  children: React.ReactNode
  /** What to do with it, in a row: a Reply button, a Menu, a form that is one button. */
  actions?: React.ReactNode
  /** Its replies: Comments, one level in. */
  replies?: React.ReactNode
  /** A form with fields, as wide as the comment: to answer it, where its answer will be, after the replies. */
  form?: React.ReactNode
}

/** One comment (§12.25). */
export function Comment(props: CommentProps) {
  const { avatar, author, time, children, actions, replies, form, className, ...rest } = props
  const pictured = avatar != null && avatar !== false
  // An empty list is none: it would be read out, and take a gap.
  const answered = replies != null && replies !== false && !(Array.isArray(replies) && replies.length === 0)
  return (
    <li {...rest} className={cx(styles.comment, pictured && styles.withAvatar, className)}>
      {pictured ? (
        <span className={styles.avatar} aria-hidden="true">
          {avatar}
        </span>
      ) : null}
      <div className={styles.main}>
        <p className={styles.head}>
          <span className={styles.author}>{author}</span>
          {time != null ? <span className={styles.time}>{time}</span> : null}
        </p>
        <div className={styles.body}>{children}</div>
        {actions != null ? <div className={styles.actions}>{actions}</div> : null}
        {answered ? <ul className={styles.replies}>{replies}</ul> : null}
        {form != null ? <div className={styles.form}>{form}</div> : null}
      </div>
    </li>
  )
}

/** Props for CommentFields: the box, its label and name, and the button's words. */
export type CommentFieldsProps = {
  /** The text box's label: "Add a comment". */
  label: React.ReactNode
  /** The button's words: "Post Comment". */
  submitLabel: React.ReactNode
  /** The button's words while it posts: "Posting…". */
  busyLabel?: React.ReactNode
  /** The name the words are posted under. Default "body". */
  name?: string
  /** Rows the box opens with. Default 3. */
  rows?: number
  /** The most characters the box takes. */
  maxLength?: number
  /** What the box starts with, and goes back to once its form is reset: words to edit, or ones the server gave back. */
  defaultValue?: string
  /**
   * Keeps what is written here under this name until it is posted, for as
   * long as the page lives: a box taken away and drawn again, in a panel
   * that was closed, has it back, and so it does if what was posted is
   * refused. One name for each thing written, the comment it answers,
   * `"reply-42"`: another name is another box. `forgetComment` drops it.
   *
   * A form with a handler of its own, and no function for its `action`, has
   * to say when it posts: pass `busy`, or go through `keepUntilPosted`.
   * Submitting it says nothing, since an app can stop that. With neither, the
   * words stay kept, and are offered again if the form closes as they are
   * posted.
   */
  keepAs?: string
  /** What the server said was wrong, under the box. */
  error?: React.ReactNode
  /** Said under the box when it is sent empty, in a `Form`. An ordinary form has the browser say it. */
  emptyError?: React.ReactNode
  /**
   * Whether it is posting. Default: whether the form around it is, for a form
   * with a function for its `action`. Say so for a form with a handler of
   * your own: `keepAs` goes by it.
   */
  busy?: boolean
  /**
   * Whether the box has to have something in it. Default `true`. `false`
   * where the form can be sent for something else as well, by a button of its
   * own; or keep it, and give that button `formNoValidate`.
   */
  required?: boolean
  /** More of the form, between the box and the button: hidden inputs, a choice of what it is about. */
  children?: React.ReactNode
  className?: string
}

/** What the composer asks of its fields besides: an empty box turns the button off. */
interface Asking extends CommentFieldsProps {
  offWhenEmpty?: boolean
}

/** What a refused answer leaves on the fields, for as long as the error is under them. */
const REFUSED = 'data-fgd-refused'

/** The box's error state [D129]. Not the Field's `invalid`: a `Form` won't be sent again over a field that has that, and only the server can say it no longer holds. */
const refusedBox = { 'aria-invalid': true, 'data-invalid': '', secondary: dangerScale } as const

/** Puts words in a box, and leaves the caret where somebody is writing if theirs are among them. */
function putIn(box: HTMLTextAreaElement, words: string) {
  const { value } = box
  let [start, end] = [0, 0]
  while (start < value.length && value[start] === words[start]) start += 1
  while (end < value.length - start && value.at(-1 - end) === words.at(-1 - end)) end += 1
  if (value !== '' && start + end === value.length) box.setRangeText(words.slice(start, words.length - end), start, start, 'preserve')
  else box.setRangeText(words, 0, value.length, 'end')
}

function Fields(props: Asking) {
  const {
    label,
    submitLabel,
    busyLabel,
    name = 'body',
    rows = 3,
    maxLength,
    defaultValue,
    keepAs,
    error,
    emptyError,
    busy,
    required = true,
    children,
    className,
    offWhenEmpty = false,
  } = props
  const { pending } = useFormStatus()
  const posting = busy ?? pending
  const refused = error != null
  const box = React.useRef<HTMLTextAreaElement | null>(null)
  // What was begun here before. Read once: from then on it is in the box.
  const [begun, setBegun] = React.useState(() => (keepAs === undefined ? undefined : begunComment(keepAs)))
  const start = begun ?? defaultValue
  const [empty, setEmpty] = React.useState((start ?? '').trim() === '')

  /** What the app has the box start with, as it was last drawn. */
  const given = React.useRef(defaultValue)
  useIsoLayoutEffect(() => {
    given.current = defaultValue
  })

  const running = React.useRef<{ sent: Sent; words: string; forgotten?: boolean } | undefined>(undefined)
  /** Whether it has been there with nothing posting. */
  const isReady = React.useRef(false)

  // Words that come back are in the box again, before any that were written since.
  useIsoLayoutEffect(() => {
    if (keepAs === undefined) return undefined
    return listenForWords({
      name: keepAs,
      read: () => box.current?.value ?? '',
      giveBack: (words) => {
        const node = box.current
        if (!node || node.value === words) return
        putIn(node, words)
        // The field and whatever is round it hear of it as if it had been typed.
        node.dispatchEvent(new Event('input', { bubbles: true }))
      },
      forget: () => {
        if (running.current) running.current.forgotten = true
      },
    })
  }, [keepAs])

  // An error under the box is an answer: what was sent was refused, from this box or from one that was here before it.
  useIsoLayoutEffect(() => {
    if (keepAs !== undefined && refused && !posting) answerComments(keepAs, true)
  })

  /**
   * What is being posted, and what was in the box as that began. Only then
   * do the words leave what is kept, if whoever posts them hasn't seen to it:
   * a form that was submitted and stopped has sent nothing, nor has a box that
   * was drawn while the words of another were on their way. What is in the
   * box as it ends is kept, unless the form started again or it was forgotten
   * since: it is what somebody would lose with the box, whatever became of the
   * rest.
   */
  React.useEffect(() => {
    if (!posting) isReady.current = true
    if (!posting || !isReady.current) return undefined
    const words = box.current?.value ?? ''
    running.current = { sent: (keepAs === undefined ? undefined : spokenFor(keepAs)) ?? sendComment(keepAs, words), words }
    return () => {
      const [ended, node] = [running.current, box.current]
      running.current = undefined
      if (ended && !ended.forgotten && node && keepAs !== undefined && node.value !== (given.current ?? '')) keepComment(keepAs, node.value)
    }
  }, [keepAs, posting])

  // Posted, or thrown away with the form: nothing is begun any more. React
  // resets a form once its action is done, however that went, and an app's own
  // handler can as well. With it would go words that were refused, any typed
  // meanwhile, and all of a box that didn't send what was posted, such as one
  // for another comment drawn in the same form since: then it is not reset.
  // Somebody's own press on a reset button always is. Heard first, so nothing
  // else in the form starts again for a reset that isn't one.
  const isThrownAway = React.useRef(false)
  React.useEffect(() => {
    const page = document
    const press = (event: MouseEvent) => {
      const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('[type="reset"]') : null
      if (!button || !box.current || button.form !== box.current.form) return
      isThrownAway.current = true
      // The form starts again as the press ends, if nothing stops it.
      window.setTimeout(() => (isThrownAway.current = false))
    }
    const restart = (event: Event) => {
      const node = box.current
      if (event.defaultPrevented || !node || event.target !== node.form) return
      if (posting && !isThrownAway.current) {
        const answered = running.current
        // The error on the page is the answer's once React resets the form. As a handler does, it can still be an earlier one's.
        const isRefused = answered?.sent.refused || (pending && node.closest(`[${REFUSED}]`) !== null)
        if (!answered || isRefused || node.value !== answered.words) {
          event.preventDefault()
          if (answered && !isRefused && keepAs !== undefined) answerComments(keepAs, false)
          return
        }
      }
      if (keepAs !== undefined) {
        // What is on its way still is, for somebody who throws away the rest.
        if (!isThrownAway.current) answerComments(keepAs, false)
        keepComment(keepAs, '')
      }
      running.current = undefined
      setBegun(undefined)
      setEmpty((defaultValue ?? '').trim() === '')
    }
    page.addEventListener('click', press, true)
    page.addEventListener('reset', restart, true)
    return () => {
      page.removeEventListener('click', press, true)
      page.removeEventListener('reset', restart, true)
    }
  }, [keepAs, defaultValue, pending, posting])

  return (
    <div {...(refused ? { [REFUSED]: '' } : null)} className={cx(styles.composer, className)}>
      <Field>
        <FieldLabel>{label}</FieldLabel>
        <Input
          ref={box as React.Ref<never>}
          multiline
          rows={rows}
          name={name}
          maxLength={maxLength}
          defaultValue={start}
          required={required && !offWhenEmpty}
          {...(refused ? refusedBox : null)}
          // For a panel round it: what is written here is not lost with it.
          data-fgd-kept={keepAs === undefined ? undefined : ''}
          onChange={(event) => {
            const words = event.currentTarget.value
            if (keepAs !== undefined) keepComment(keepAs, words)
            setEmpty(words.trim() === '')
          }}
        />
        {emptyError != null ? <FieldError match="valueMissing">{emptyError}</FieldError> : null}
        {refused ? <FieldError match>{error}</FieldError> : null}
      </Field>
      {children}
      <div className={styles.composerActions}>
        {/* Focusable while disabled: the box clears as a comment is posted, and the button that posted it keeps focus. */}
        <Button
          type="submit"
          variant="solid"
          size="sm"
          aria-busy={posting || undefined}
          disabled={offWhenEmpty && empty}
          focusableWhenDisabled
        >
          {posting && busyLabel != null ? busyLabel : submitLabel}
        </Button>
      </div>
    </div>
  )
}

/**
 * The composer's box and button without a form of their own (§12.25), for an
 * app that has one: a `Form`, or whatever wraps its server actions. The box
 * is required, and the button is never off, so it posts before the page's
 * JavaScript is there.
 */
export function CommentFields(props: CommentFieldsProps) {
  return <Fields key={props.keepAs} {...props} />
}

type CommentComposerPosting =
  | {
      /**
       * Called with the words; resolve to clear the box. Words typed
       * meanwhile stay. With an `action` too, it is called in the action's
       * place once the page's JavaScript is there.
       */
      onSubmit: (text: string) => void | Promise<void>
      action?: string | ((data: FormData) => void | Promise<void>)
    }
  | {
      /**
       * Where the form posts to, or a server action: the composer is then an
       * ordinary form, which works without JavaScript. The words are its
       * `name`.
       */
      action: string | ((data: FormData) => void | Promise<void>)
      onSubmit?: undefined
    }

/** Props for CommentComposer: CommentFields' and what posts it, a handler, an action or both. */
export type CommentComposerProps = Omit<CommentFieldsProps, 'busy' | 'required'> & CommentComposerPosting

const neverChanges = () => () => {}

function Composer(props: CommentComposerProps) {
  const { onSubmit, action, className, name = 'body', ...fields } = props
  const { keepAs } = fields
  const [busy, setBusy] = React.useState(false)

  // A server's action is left as it is in the page's first HTML, where it is what posts the form before the page's JavaScript is there.
  const inBrowser = React.useSyncExternalStore(neverChanges, () => true, () => false)
  const posts = inBrowser && keepAs !== undefined && typeof action === 'function' ? keepUntilPosted(keepAs, action) : action

  const post = async (event: React.FormEvent<HTMLFormElement>) => {
    if (onSubmit === undefined) return
    event.preventDefault()
    const form = event.currentTarget
    const box = form.elements.namedItem(name) as HTMLTextAreaElement
    const sent = box.value
    if (sent.trim() === '' || busy) return
    setBusy(true)
    try {
      await (keepAs === undefined ? onSubmit(sent) : keepUntilPosted(keepAs, onSubmit)(sent))
      // Cleared only if it still holds what was sent: words typed while it posted stay.
      if (box.value === sent) form.reset()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      action={posts}
      method={typeof action === 'string' ? 'post' : undefined}
      className={cx(styles.composerForm, className)}
      onSubmit={onSubmit === undefined ? undefined : post}
    >
      <Fields
        {...fields}
        name={name}
        busy={onSubmit === undefined ? undefined : busy}
        // An ordinary form's button is on from the start: without JavaScript nothing would turn it on.
        offWhenEmpty={action === undefined}
      />
    </form>
  )
}

/** Writes a comment (§12.25). */
export function CommentComposer(props: CommentComposerProps) {
  return <Composer key={props.keepAs} {...props} />
}
