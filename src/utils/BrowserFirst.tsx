'use client'

import * as React from 'react'
import { Field as BaseField } from '@base-ui/react/field'

import { useMergedRef } from './assignRef'
import { FieldPartsContext } from './fieldParts'

/*
 * Internal: a checkbox, a radio, or a switch that is the browser's own until
 * the page has its script, and for good where there is none.
 *
 * Base UI draws a `<span>` with the role, and hides the browser's control
 * beside it from a keyboard and a screen reader, since the script does all of
 * the work. As the server sends it that is a control with no name, that does
 * nothing for a key, and a box in a group posts no value. So the server sends
 * the browser's control instead, unseen over the drawn one: it has the
 * label's name, takes the keys, and posts. What is drawn follows it in CSS
 * (`:has(> input:checked)`), in the same place and size. Once the script is
 * there Base UI's takes its place, before anything is drawn, with what was
 * picked meanwhile, which the app hears of as it would have; and with focus.
 * A press that is on just then ends on what took the control's place, and
 * counts there: see `finishPress`.
 * An app's `ref` has the browser's control first, and then the drawn one.
 *
 * Not exported from any index.
 */

/** Whether the page was opened again, which has a browser put back what its controls held. */
function openedAgain(): boolean {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entry !== undefined && (entry.type === 'reload' || entry.type === 'back_forward')
}

const neverChanges = () => () => {}

/** Whether the page has its script: not as the server draws it, nor as React takes that up, and from then on. What only a browser draws has it at once. */
export function useScripted(): boolean {
  const inBrowser = React.useSyncExternalStore(neverChanges, () => true, () => false)
  const [scripted, setScripted] = React.useState(inBrowser)
  React.useLayoutEffect(() => setScripted(true), [])
  return scripted
}

/** What the browser's own control held as the script came. */
interface Held {
  /** Whether somebody picked it, which may differ from what the app has by now: a value it knows only in the browser. */
  picked: boolean
  checked: boolean
  focused: boolean
  focusVisible: boolean
  /** Whether it may be being pressed. In Firefox only the focus tells: what takes that from something else as it is pressed is not `:active` any more. */
  pressed: boolean
}

/** Whether it may be being pressed as the script comes. */
function isPressed(input: HTMLInputElement, focused: boolean): boolean {
  // A press can have React take the page over at once, and that one says where it began: the focus may still be somewhere else.
  const event = input.ownerDocument.defaultView?.event
  if (event?.type === 'pointerdown') return input.parentElement!.contains(event.target as Node)
  return focused || input.matches(':active')
}

/**
 * The rest of a press that began on the browser's control, before the page
 * had its script. A browser makes no click of one that ends on another
 * element than it began on, where that one is gone: so it is made here, if
 * the mouse is let go of in the same row. Answers how to stop waiting for it.
 */
function finishPress(row: HTMLElement, input: HTMLInputElement): () => void {
  const listening = new AbortController()
  const once = { capture: true, once: true, signal: listening.signal }
  let after: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(after)
    listening.abort()
  }
  const letGo = ({ button, target }: MouseEvent) => {
    if (button !== 0 || !row.contains(target as Node)) return stop()
    after = setTimeout(() => {
      stop()
      input.click()
      // React took the page over on the press itself, so the focus it brings found nothing to go to.
      if (input.ownerDocument.activeElement === input.ownerDocument.body) row.querySelector<HTMLElement>(':scope > [role]')?.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
    })
    // One that began on the row's words is a click of the browser's own, which comes before that: they are still there.
    row.addEventListener('click', stop, once)
  }
  input.ownerDocument.addEventListener('mouseup', letGo, once)
  // Another press, so the one before the script was over by then. Not `mousedown`: React takes a page over on the `pointerdown` that comes before it, so that one may be of this very press.
  input.ownerDocument.addEventListener('pointerdown', stop, once)
  return stop
}

/**
 * Whether the control is still the browser's, whose `<input>` is a child of
 * `row`, as Base UI's is after it. For a control that applies at once, what a
 * page that is opened again brings back is no answer: a setting may have been
 * changed elsewhere since, and nobody asked for it now. `atOnce` leaves that
 * be.
 */
export function useBrowserFirst(row: React.RefObject<HTMLElement | null>, { atOnce = false }: { atOnce?: boolean } = {}): boolean {
  const scripted = useScripted()
  const held = React.useRef<Held | null>(null)

  React.useLayoutEffect(() => {
    const input = row.current?.querySelector<HTMLInputElement>(':scope > :is(input[type="checkbox"], input[type="radio"])')
    if (!input) return undefined
    const active = () => (input.getRootNode() as Document | ShadowRoot).activeElement
    if (!scripted) {
      const { checked, defaultChecked } = input
      const focused = active() === input
      const now: Held = {
        picked: checked !== defaultChecked && !(atOnce && openedAgain()),
        checked,
        focused,
        focusVisible: input.matches(':focus-visible'),
        pressed: isPressed(input, focused),
      }
      held.current = now
      // An app may give it focus as soon as the page has its script, before the lasting one is there.
      const focus = () => {
        now.focused = true
        now.focusVisible = input.matches(':focus-visible')
      }
      input.addEventListener('focus', focus)
      return () => input.removeEventListener('focus', focus)
    }
    if (held.current === null) return undefined
    const { picked, checked, focused, focusVisible, pressed } = held.current
    held.current = null
    // Of the radios only the one that was picked: the other one is let go by it.
    const pick = picked && checked !== input.checked && (checked || input.type !== 'radio')
    const finish = pressed && row.current ? finishPress(row.current, input) : undefined
    if (!pick && !focused) return finish
    // Once React is done, and still before anything is drawn. One after another, so that a group hears of each with the one before it.
    queueMicrotask(() => {
      if (pick) input.click()
      const elsewhere = active()
      if (!focused || (elsewhere !== null && elsewhere !== input.ownerDocument.body)) return
      row.current?.querySelector<HTMLElement>(':scope > [role]')?.focus({ preventScroll: true, focusVisible } as FocusOptions)
    })
    return finish
  }, [scripted, row, atOnce])

  return !scripted
}

/** A radio's value as Base UI posts it. */
const posted = (value: unknown) => (value === undefined || typeof value === 'string' ? value : value === null ? '' : JSON.stringify(value))

/** The attributes Base UI gives what it draws, which the styles go by. */
export interface DrawnState {
  'data-checked'?: ''
  'data-unchecked'?: ''
  'data-indeterminate'?: ''
  'data-disabled'?: ''
  'data-readonly'?: ''
}

interface BrowserFirstProps {
  type: 'checkbox' | 'radio'
  role?: 'switch'
  /** What the component would give Base UI's root: its names, its value, and whatever else an app passed. */
  given: object
  checked: boolean
  indeterminate?: boolean
  /** What its group says of it. */
  group?: { name?: string; disabled?: boolean; readOnly?: boolean; required?: boolean; form?: string }
  /** The drawn part's class, and the input's. */
  className: string
  inputClassName: string
  children: (state: DrawnState) => React.ReactNode
}

/** The names an app gives to Base UI's root of any of the three. */
interface Given {
  id?: string
  name?: string
  form?: string
  value?: unknown
  uncheckedValue?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  parent?: boolean
  title?: string
  tabIndex?: number
  autoFocus?: boolean
  style?: unknown
  ref?: React.Ref<HTMLElement>
  inputRef?: React.Ref<HTMLInputElement>
}

const flag = (on: boolean | undefined) => (on ? '' : undefined)

/** The drawn part, for the eye alone, and the browser's own control over it. */
export function BrowserFirst(props: BrowserFirstProps) {
  const { type, role, given, checked, indeterminate = false, group = {}, className, inputClassName, children } = props
  const field = React.useContext(FieldPartsContext)
  const { id, name: ownName, form = group.form, value, uncheckedValue: _needsScript, parent, title, tabIndex, autoFocus, style, ref, inputRef, ...rest } = given as Given
  const mergedRef = useMergedRef(ref as React.Ref<HTMLInputElement> | undefined, inputRef)
  const name = parent ? undefined : (field.name ?? group.name ?? ownName)
  const disabled = Boolean(field.disabled || group.disabled || rest.disabled)
  const readOnly = Boolean(group.readOnly || rest.readOnly)
  const others = Object.entries(rest)
  const its = (start: string) => Object.fromEntries(others.filter(([key]) => key.startsWith(start)))

  // Nothing in a form is read-only to a browser but a text box: a disabled one can't be changed, and doesn't post.
  const held = readOnly && !disabled
  const state: DrawnState = {
    'data-checked': flag(checked && !indeterminate),
    'data-unchecked': flag(!checked && !indeterminate),
    'data-indeterminate': flag(indeterminate),
    'data-disabled': flag(disabled),
    'data-readonly': flag(readOnly),
  }

  return (
    <>
      <span
        {...its('data-')}
        {...state}
        className={className}
        style={typeof style === 'object' && style !== null ? (style as React.CSSProperties) : undefined}
        data-drawn=""
        aria-hidden="true"
      >
        {children(state)}
      </span>
      {/* Only for the id a FieldLabel's `for` has, which Base UI makes up: disabled, it is no control to the Field. */}
      <BaseField.Control
        disabled
        id={id}
        render={(labeled) => (
          <input
            // A browser calls one that has to be ticked, and isn't yet, invalid from the start.
            aria-invalid={field.invalid ?? false}
            {...its('aria-')}
            ref={mergedRef}
            type={type}
            role={role}
            id={labeled.id}
            title={title}
            tabIndex={tabIndex}
            autoFocus={autoFocus}
            name={name}
            form={form}
            value={posted(value)}
            defaultChecked={checked}
            disabled={disabled || readOnly}
            required={group.required || rest.required}
            className={inputClassName}
          />
        )}
      />
      {held && checked && name !== undefined ? <input type="hidden" name={name} form={form} value={posted(value) ?? 'on'} /> : null}
    </>
  )
}
