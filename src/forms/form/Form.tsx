'use client'

import * as React from 'react'
import { flushSync } from 'react-dom'
import { Form as BaseForm } from '@base-ui/react/form'
import { mergeProps } from '@base-ui/react/merge-props'
import { cva, type VariantProps } from 'class-variance-authority'

import { FAILED, isShutIn, openPanelsAround } from '../../disclosure/collapsible/openPanels'
import { Alert } from '../../feedback/alert'
import { Link } from '../../actions/link'
import { useMergedRef } from '../../utils/assignRef'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { focusable } from './focusable'
import styles from './form.module.css'

/*
 * Form (§10.2): anything submitted. Instant-apply settings are switches.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: form.module.css; CVA function `form`.
 * - Axes: `primary`, `secondary` → scales module classes (structure takes
 *   `primary` only; `secondary` is accepted unused).
 * - Compound variants: none. Defaults: color axes none.
 * - Color fallback: inherits the scope. The summary is an Alert whose
 *   secondary is the danger scale [D129].
 * - States: `aria-busy` (set from `busy`) → the form is inert, the submit
 *   reads "-ing…" at its rest width [D84].
 * - Parts: base, summary (an Alert, status danger; `summaryTitle`,
 *   `summaryList`), actions; `row` holds a short pair.
 * - Scope: none.
 * - Container: the root is the inline-size container `form`; short pairs
 *   share a row from 480 px, fieldset padding and the butted submit's
 *   stack guard read it below 360 px (§5.10.2) [D163].
 */
export const form = cva(styles.base, {
  variants: {
    // Color axes: never defaulted [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type FormVariants = VariantProps<typeof form>

/** Props for Form: Base UI Form props plus `busy` and the color axes. */
export type FormProps<Values extends Record<string, unknown> = Record<string, unknown>> = Omit<
  BaseForm.Props<Values>,
  'className'
> & {
  /** Extra class names, added after the module's own. */
  className?: string
  /**
   * While the submission is pending: the form is `inert` and
   * `aria-busy`, and focus returns to where it was submitted from after,
   * unless the person has done something since. Give the solid submit its "-ing…" label ("Sending…").
   */
  busy?: boolean
  /** Primary Radix scale: structure and inherited control roles. Never defaulted. */
  primary?: FormVariants['primary']
  /** Secondary Radix scale: accepted, unused. */
  secondary?: FormVariants['secondary']
}

/** A submit, for as long as the person has done nothing since. */
interface Submission {
  /** What had focus in the form, or opened the popup that had it. */
  from: HTMLElement | null
  /** The form's controls then, in the order of the page: by them its place is found again. */
  controls: HTMLElement[]
  /** Where focus was handed back to after `busy`. */
  returned: HTMLElement | null
}

type Errors = NonNullable<BaseForm.Props['errors']>

/** What the server said of the last submit, and what is left of it to be shown now that the form was submitted again. */
interface Answered {
  errors: Errors
  left: Errors
}

const NONE: Errors = {}
const isEmpty = (errors: Errors): boolean => Object.keys(errors).length === 0

/** The same words for the same fields. An app may well write the object anew each time it draws. */
const isSame = (one: Errors, other: Errors): boolean => {
  const names = Object.keys(one)
  return names.length === Object.keys(other).length && names.every((name) => String(one[name]) === String(other[name]))
}

/** What was said of the fields that are still as they were: Base UI takes it away as one is changed. */
const unchanged = (form: HTMLFormElement, errors: Errors): Errors =>
  Object.fromEntries(
    Object.entries(errors).filter(([name]) => {
      const named = form.elements.namedItem(name)
      const control = named instanceof RadioNodeList ? named[0] : named
      return !(control instanceof Element) || control.closest('[data-invalid]') !== null
    }),
  )

/** How long after `busy` what the submit changed may still take focus away: a row leaving, a panel closing. */
const SETTLING = 600

const SUBMITS = 'button:not([type]), button[type="submit"], input[type="submit"]'

/** The last or first of the controls that `form` still holds, as an index; -1 where none is left. */
const survivor = (form: HTMLElement, controls: HTMLElement[], from: number, step: 1 | -1): number => {
  for (let index = from + step; index >= 0 && index < controls.length; index += step) {
    if (form.contains(controls[index])) return index
  }
  return -1
}

/**
 * What is in the place of the control the submit came from, if it is of the
 * same kind, and where among the form's controls that place is.
 *
 * The place is found between the nearest controls before and after it that are
 * still there, not by counting from the top: a summary may leave with the same
 * save. What was lost between those two and what is new between them match by
 * kind and order: a third checkbox drawn anew is the third again. Where
 * nothing is new, the control has gone, and what followed has moved up: the
 * next row's button, say.
 */
function placeOf(form: HTMLElement, from: HTMLElement, controls: HTMLElement[]) {
  const now = focusable(form)
  if (form.contains(from)) return { now, place: now.indexOf(from), successor: null }

  const alike = (control: HTMLElement | undefined): control is HTMLElement =>
    control?.tagName === from.tagName && control.getAttribute('role') === from.getAttribute('role')
  const at = controls.indexOf(from)
  const before = survivor(form, controls, at, -1)
  const after = survivor(form, controls, at, 1)
  const start = before < 0 ? 0 : now.indexOf(controls[before]) + 1
  const end = after < 0 ? now.length : Math.max(start, now.indexOf(controls[after]))
  const lost = controls.slice(before + 1, after < 0 ? undefined : after).filter(alike)
  const drawn = now.slice(start, end).filter(alike)
  const offset = at - before - 1
  const movedUp = now[start + offset]
  const successor = drawn[lost.indexOf(from)] ?? (drawn.length === 0 && alike(movedUp) ? movedUp : null)
  return { now, place: Math.min(start + offset, end), successor }
}

/**
 * Focuses what the submit came from, without scrolling: itself, what is in its
 * place now, or the submit button nearest to that place, the ones after it
 * first. A row's own button may have gone with the row, and a field may be
 * shut in a panel.
 *
 * Where it came from nowhere in the form there is nothing to go by, and
 * nothing is focused: a guess may be a button that removes something, out of
 * sight, with a Space meant to scroll on its way. Nor is the button that
 * submitted, which nobody may have pressed: Enter stands in for the form's
 * first, and an app may name any.
 */
function focusSubmission(form: HTMLElement, { from, controls }: Submission): HTMLElement | null {
  if (!from) return null
  const { now, place, successor } = placeOf(form, from, controls)
  const nearest = [...now.slice(place), ...now.slice(0, place).reverse()]
  const submits = nearest.filter((control) => control.matches(SUBMITS) && control.tabIndex >= 0)
  for (const target of [from, successor, ...submits]) {
    if (!target || !form.contains(target)) continue
    target.focus({ preventScroll: true })
    if (form.ownerDocument.activeElement === target) return target
  }
  return null
}

/**
 * A Base UI Form, one column at `--fgd-container-step`. Base UI validates on submit,
 * then checks failed fields again as they change (pass `validationMode="onBlur"` to a Field that should wait for it).
 * Order: an optional `FormSummary`, fields, and fieldsets, then
 * `FormActions`. A closed Accordion or Collapsible panel opens when a field
 * inside it fails, so the failing field can take focus.
 */
export function Form<Values extends Record<string, unknown> = Record<string, unknown>>(
  props: FormProps<Values>,
) {
  const { busy, primary, secondary, className, ref, ...rest } = props
  const scope = useScopeAttributes()

  const formRef = React.useRef<HTMLFormElement | null>(null)
  const mergedRef = useMergedRef(ref, formRef)
  /*
   * The last submit, until the person does something else: focus is only ever
   * moved for them while it is still where the submit left it.
   */
  const submission = React.useRef<Submission | null>(null)
  const forget = React.useRef<(() => void) | null>(null)
  /**
   * The control that last had focus, and what has it in a popup of that control: a popup is elsewhere on the
   * page, but React passes its focus on to the form. A Select that saves submits while its list has focus.
   */
  const inside = React.useRef<{ control: HTMLElement; popup: HTMLElement | null } | null>(null)
  const follow = (event: React.FocusEvent<HTMLFormElement>) => {
    const target: HTMLElement = event.target
    if (event.currentTarget.contains(target)) inside.current = { control: target, popup: null }
    else if (inside.current) inside.current.popup = target
  }
  const remember = (form: HTMLFormElement) => {
    forget.current?.()
    const doc = form.ownerDocument
    const { activeElement } = doc
    let from: HTMLElement | null = null
    if (form.contains(activeElement)) from = activeElement as HTMLElement
    else if (inside.current?.popup && form.contains(inside.current.control)) {
      const { control, popup } = inside.current
      // Still in the popup, or left behind by one that has just closed.
      if (activeElement === popup || (activeElement === doc.body && !popup.isConnected)) from = control
    }
    submission.current = {
      from,
      controls: from ? focusable(form) : [],
      returned: null,
    }
    const drop = () => {
      submission.current = null
      forget.current = null
      doc.removeEventListener('pointerdown', drop, true)
      doc.removeEventListener('keydown', drop, true)
    }
    doc.addEventListener('pointerdown', drop, true)
    doc.addEventListener('keydown', drop, true)
    forget.current = drop
  }
  React.useEffect(() => () => forget.current?.(), [])

  /*
   * `errors` is what the server said of what was sent then. To Base UI a field
   * is wrong until it is changed itself, and it submits nothing while one is:
   * not where the field beside it was put right, nor to try again. So on a
   * submit the old answer goes away, right before Base UI looks. It stays away
   * while the form is busy, until the next answer. Where nothing was sent, a
   * field having failed its own check, what is left of it is back before
   * anything is drawn.
   */
  const { errors } = rest
  const [answered, setAnswered] = React.useState<Answered | null>(null)
  const isOld =
    answered !== null && errors !== undefined && (errors === answered.errors || (busy === true && isSame(errors, answered.errors)))
  // One object for none: Base UI moves focus to what failed at the first new one after a submit, which has to be the answer.
  const said = isOld ? answered.left : errors
  const shown = said === undefined || isEmpty(said) ? NONE : said
  const submitAgain = (form: HTMLFormElement) => {
    if (errors === undefined || isEmpty(errors)) return
    const left = unchanged(form, shown)
    flushSync(() => setAnswered({ errors, left: NONE }))
    requestAnimationFrame(() => {
      if (!form.inert) flushSync(() => setAnswered({ errors, left }))
    })
  }

  /** Whether the failures of the last submit (or of the first render) are still to be shown: once, so a panel closed again stays closed. */
  const unshown = React.useRef(true)

  /*
   * Fields are marked as failing once React has drawn them, after Base UI has
   * tried to focus the first one. Open the closed panels around them, then
   * focus that first one if it was in such a panel, unless something else (a
   * FormSummary, the person) has focus by now. Only fields that Form fails are
   * looked at: an `<input required>` outside a Field does not stop it.
   */
  const showFailures = React.useCallback(() => {
    const form = formRef.current
    if (!form || !unshown.current) return
    const controls = Array.from(form.querySelectorAll<HTMLElement>(FAILED))
    if (controls.length === 0) return
    unshown.current = false
    const missed = isShutIn(controls[0])
    for (const control of controls) {
      if (isShutIn(control)) control.dispatchEvent(new Event('invalid'))
    }
    const { activeElement, body } = form.ownerDocument
    const sent = submission.current
    if (!missed || !sent || ![null, body, sent.from, sent.returned].includes(activeElement as HTMLElement | null)) return
    // A group is marked beside its boxes, and cannot take focus itself.
    for (const control of controls) {
      control.focus()
      if (control.ownerDocument.activeElement !== control) continue
      if (control instanceof HTMLInputElement) control.select()
      return
    }
  }, [])

  React.useEffect(() => {
    if (!rest.errors) return undefined
    const frame = requestAnimationFrame(showFailures)
    return () => cancelAnimationFrame(frame)
  }, [rest.errors, showFailures])

  // `inert` takes focus off the submit button for good. When the form is live again and nothing else (a
  // summary, a failing field, the app, the person) has taken it, give it back, or a keyboard starts from the
  // top of the page. Without scrolling: the person may be reading elsewhere by now. And for as long as the
  // answer is still changing the page, since what was given focus may go with a row, or be shut in a panel.
  const wasBusy = React.useRef(busy)
  React.useEffect(() => {
    const ended = wasBusy.current && !busy
    wasBusy.current = busy
    const sent = submission.current
    if (!ended || !sent) return undefined
    const until = performance.now() + SETTLING
    let frame = requestAnimationFrame(function look() {
      const form = formRef.current
      // Another submit, or the person has done something.
      if (!form || submission.current !== sent) return
      const { activeElement, body } = form.ownerDocument
      const ours = [sent.from, sent.returned, sent.from && placeOf(form, sent.from, sent.controls).successor]
      if (activeElement === null || activeElement === body) sent.returned = focusSubmission(form, sent)
      else if (!ours.includes(activeElement as HTMLElement)) return
      if (performance.now() < until) frame = requestAnimationFrame(look)
    })
    return () => cancelAnimationFrame(frame)
  }, [busy])

  return (
    <BaseForm<Values>
      {...mergeProps<'form'>(
        {
          onFocusCapture: follow,
          onSubmitCapture: (event) => {
            if (event.target !== event.currentTarget) return
            remember(event.currentTarget)
            unshown.current = true
            submitAgain(event.currentTarget)
            requestAnimationFrame(showFailures)
          },
        },
        rest as React.ComponentPropsWithRef<'form'>,
      )}
      errors={shown}
      ref={mergedRef}
      {...scope}
      aria-busy={busy || undefined}
      inert={busy || undefined}
      className={form({ primary, secondary, className })}
    />
  )
}

/** One failing field in the summary: the field's `id` and the message that links to it. */
export interface FormSummaryError {
  /** The `id` of the field's control; the link moves focus there. */
  id: string
  /** The field's error message, as at the field. */
  message: React.ReactNode
}

/** Props for FormSummary. */
export interface FormSummaryProps {
  /** The heading, in `typeSubhead`: "Fix 2 fields to continue". */
  title: React.ReactNode
  /** The failing fields, each a link that moves focus to its control. */
  errors: readonly FormSummaryError[]
  /** Extra class names, added after the module's own. */
  className?: string
}

/**
 * The error summary at the top of the form: the danger Alert with
 * a heading and a link to each failing field. Render it only while there
 * are errors; it takes focus when it appears.
 */
export function FormSummary(props: FormSummaryProps) {
  const { title, errors, className } = props
  const ref = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    const summary = ref.current
    if (!summary) return
    summary.focus()
    // Base UI's Form then focuses the first invalid control from its own
    // effect, which runs after this one, and calls `select()` on it, which
    // focuses it again. Take focus back through that call, then stop
    // guarding; stop at once if the user presses a key or a pointer first.
    const form = summary.closest('form')
    if (!form) return
    const doc = summary.ownerDocument
    const release = () => {
      form.removeEventListener('focusin', keep, true)
      doc.removeEventListener('pointerdown', release, true)
      doc.removeEventListener('keydown', release, true)
    }
    const keep = (event: FocusEvent) => {
      if (event.target instanceof Node && summary.contains(event.target)) return
      queueMicrotask(release)
      summary.focus()
    }
    form.addEventListener('focusin', keep, true)
    doc.addEventListener('pointerdown', release, true)
    doc.addEventListener('keydown', release, true)
    return release
  }, [])

  const focusField = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    event.preventDefault()
    // The person asked for this one, so its row opens even where only one may be open.
    openPanelsAround(target)
    target.focus()
    target.scrollIntoView({ block: 'center' })
  }

  return (
    <Alert
      ref={ref}
      status="danger"
      // The heading says what is wrong.
      statusLabel={null}
      tabIndex={-1}
      className={cx(styles.summary, className)}
    >
      <h2 className={styles.summaryTitle}>{title}</h2>
      <ul className={styles.summaryList}>
        {errors.map((error) => (
          <li key={error.id}>
            <Link href={`#${error.id}`} onClick={(event) => focusField(event, error.id)}>
              {error.message}
            </Link>
          </li>
        ))}
      </ul>
    </Alert>
  )
}

/** Props for FormRow: `div` props. */
export type FormRowProps = React.ComponentPropsWithRef<'div'>

/**
 * A short pair, such as city and postal code: a 2:1 row that stacks when both
 * fields do not fit, and always shares the row from 480 px of form width.
 */
export function FormRow(props: FormRowProps) {
  const { className, ...rest } = props
  return <div {...rest} className={cx(styles.row, className)} />
}

/** Props for FormActions: `div` props. */
export type FormActionsProps = React.ComponentPropsWithRef<'div'>

/**
 * The action row, `--size-px-5` below the last field. Author the solid
 * submit (`size="lg"`) last: it shows first and full width at base, and
 * last (rightmost) from `--md-n-above`.
 */
export function FormActions(props: FormActionsProps) {
  const { className, ...rest } = props
  return <div {...rest} className={cx(styles.actions, className)} />
}
