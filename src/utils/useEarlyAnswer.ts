'use client'

import * as React from 'react'

/*
 * Internal: takes up what somebody typed or picked before the page's script
 * was there, on a slow phone. The browser's own control has it, but React
 * never says so: it leaves a one-line box as it is and tells nobody, and at
 * the next render puts a controlled one back to what the app knows. A drawn
 * checkbox, radio, or switch goes back at once, since the one behind it is
 * always controlled. So once the page has its script, each control that is not
 * as it was sent does again what the person did, and everybody hears of it as
 * they would have: the app, the Field, and the group. What was typed isn't
 * touched, nor the cursor in it.
 *
 * It is the same where the browser itself filled something in meanwhile: a
 * saved password, or what a form held when the page was left. For a control
 * that applies at once that would be wrong, since nobody asked for it now: a
 * page that is opened again may bring back a setting that was changed
 * elsewhere since. On such a page `atOnce` puts a switch back to what was sent.
 *
 * Not exported from any index.
 */

type Control = HTMLInputElement | HTMLTextAreaElement

/** What React last saw in a control: with it out of date, the next event is news. */
interface Watched {
  _valueTracker?: { setValue(value: string): void }
}

/** What a control says when nobody has changed it: a date box, for one, shows nothing for a default that is no date. */
function untouched(control: Control): string {
  const blank = control.cloneNode() as Control
  blank.value = control.defaultValue
  return blank.value
}

/** Sets what a control says without React's knowing, so that the event after it is news. */
function type(control: Control, text: string) {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), 'value')?.set?.call(control, text)
}

/** What it takes to say what was done in a control early, or null when nothing was. */
function doneIn(control: Control): (() => void) | null {
  if (control instanceof HTMLInputElement && (control.type === 'checkbox' || control.type === 'radio')) {
    const { checked } = control
    // Of the radios only the one that was picked: the other one was let go by it.
    if (checked === control.defaultChecked || (control.type === 'radio' && !checked)) return null
    return () => {
      control.checked = !checked
      control.click()
    }
  }

  if (control instanceof HTMLInputElement && control.type === 'file') {
    return control.files?.length ? () => control.dispatchEvent(new Event('change', { bubbles: true })) : null
  }

  const { value: typed } = control
  if (typed === control.defaultValue) return null
  const before = untouched(control)
  if (typed === before) return null
  const { selectionStart, selectionEnd } = control
  return () => {
    // Another render came in between, and took it away.
    if (control.value !== typed) {
      type(control, typed)
      if (selectionStart !== null) control.setSelectionRange(selectionStart, selectionEnd)
    }
    ;(control as Watched)._valueTracker?.setValue(before)
    // Somebody still in it is typing: a list of suggestions opens, as it would have. In one they have left it stays shut.
    const inputType = control.ownerDocument.activeElement === control ? 'insertText' : ''
    control.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }))
  }
}

/** Whether the page was opened again, which has a browser put back what its controls held. */
function openedAgain(): boolean {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entry !== undefined && (entry.type === 'reload' || entry.type === 'back_forward')
}

/** Give it the control itself, or what holds it and a selector for the controls in there that are its own. */
export function useEarlyAnswer(ref: React.RefObject<HTMLElement | null>, own?: string, { atOnce = false }: { atOnce?: boolean } = {}) {
  const taken = React.useRef(false)

  React.useLayoutEffect(() => {
    const node = ref.current
    if (taken.current || node === null) return
    taken.current = true
    const controls = own === undefined ? [node as Control] : Array.from(node.querySelectorAll<Control>(own))
    if (atOnce && openedAgain()) {
      for (const control of controls) if (control instanceof HTMLInputElement) control.checked = control.defaultChecked
      return
    }
    const done = controls.map(doneIn).filter((again) => again !== null)
    // Once React is done, and still before anything is drawn. One after another, so that a group hears of each with the one before it.
    if (done.length > 0) queueMicrotask(() => done.forEach((again) => again()))
  }, [ref, own, atOnce])
}
