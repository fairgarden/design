import type * as React from 'react'
import { flushSync } from 'react-dom'

/** A control that Form's own check has failed: marked by Base UI, in a field it has marked too. */
export const FAILED = '[data-invalid] [aria-invalid="true"]:not([aria-hidden="true"])'

/** The `detail` of an `invalid` event that stands for someone asking to see this very control. */
const ASKED = 'asked'

/** How long a refusal may take to show: Base UI decides in a task, and hides the panel in the frame after it. */
const REFUSING = 200

/*
 * Opens a closed panel the way find-in-page does: Base UI listens for
 * `beforematch` on it, calls `onOpenChange`, which may refuse, and skips the
 * reveal's motion.
 *
 * What the browser does by itself then, taking away `hidden`, is done here at
 * once: whoever asked is about to focus something inside. Base UI hears of it
 * a moment later, when React is not in the middle of anything (an app may
 * check its form in an effect), and one panel at a time, or two rows opened in
 * one go would each start from the same open rows.
 *
 * Where the app refuses, or takes its time, Base UI hides the panel again, and
 * with it what was focused meanwhile: focus goes back to where it was.
 */
function open(panel: HTMLElement) {
  const { activeElement, body } = panel.ownerDocument
  panel.removeAttribute('hidden')
  const refused = new MutationObserver(() => {
    if (!panel.hidden) return
    refused.disconnect()
    if (!panel.contains(panel.ownerDocument.activeElement)) return
    if (activeElement instanceof HTMLElement && activeElement !== body) activeElement.focus({ preventScroll: true })
  })
  refused.observe(panel, { attributeFilter: ['hidden'] })
  setTimeout(() => refused.disconnect(), REFUSING)
  queueMicrotask(() => {
    flushSync(() => {
      panel.dispatchEvent(new Event('beforematch'))
    })
  })
}

/** Opens every closed panel around a control that someone has asked for, even where only one may be open. */
export function openPanelsAround(control: Element) {
  if (control.closest('[hidden]')) control.dispatchEvent(new CustomEvent('invalid', { detail: ASKED }))
}

/*
 * A field that fails validation inside a closed panel cannot take focus, so
 * the browser stops the form without a word. A panel therefore opens when
 * something inside it fires `invalid`, before the browser looks for a field to
 * focus. Form, which turns the browser's check off, fires the same event at
 * the controls it has failed. An app that only asks (`form.checkValidity()`)
 * fires it too, and nothing tells the two apart: `form.matches(':invalid')`
 * asks without it.
 *
 * `single` is the root of an accordion that keeps one row open: there only the
 * row of its first failing control opens, or the last one would win. The first
 * is read from the page, in its order: the browser's own check fails what is
 * `:invalid`, Form's what Base UI has marked.
 */
export function openOnInvalid(event: React.SyntheticEvent<HTMLElement>, single?: Element | null) {
  const panel = event.currentTarget
  if (!panel.hidden) return
  if (single && (event.nativeEvent as CustomEvent).detail !== ASKED) {
    const failing = event.nativeEvent.isTrusted ? ':invalid:not(fieldset)' : FAILED
    const first = single.querySelector(failing)
    if (first && !panel.contains(first)) return
  }
  open(panel)
}
