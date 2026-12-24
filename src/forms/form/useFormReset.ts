import * as React from 'react'

import { focusable } from './focusable'

/** A start of a control: when it is first drawn, and at every reset. */
interface Start<Value> {
  key: number
  from: Value
  /** It has been reset, and nobody has changed it since: a new default still counts. */
  follows: boolean
  /** Its form was reset: it starts again at the next render. */
  again: boolean
}

/** Whether two defaults say the same: apps write arrays in place, a new one at every render. */
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  try {
    return JSON.stringify(a) === JSON.stringify(b)
  } catch {
    return true
  }
}

/*
 * A form that is reset returns the browser's own inputs to their defaults: by
 * a `type="reset"` button, by React after every `<form action>`, or by the app.
 * Base UI hides a checkbox or radio behind each drawn one and does not hear of
 * the reset, so the drawn one would go on showing one answer while the form
 * posts another. The control starts again instead, from its default (or from
 * its value, when it is controlled), as a native one does. A control that
 * posts text (Select, Combobox, Slider) needs none of this: React keeps the
 * text's default at the current value, so a reset leaves it alone.
 *
 * An app that saves a form passes what was saved as the new default. It is
 * taken up at the reset, and also when it comes an update later, for as long
 * as nobody has changed the control since: held to the old one, the control
 * would show, and post, what was there before. Once the person has changed
 * it, and before any reset, a new default waits for the next one. All of that
 * is what a native checkbox does under React.
 *
 * Base UI wants a default to stay as it started, so a new one comes with a new
 * key. It is read while rendering, not when the reset is heard: React resets a
 * form in the very commit that brings the new default.
 *
 * Give `key` and `from` to the Base UI root, `ref` to an element that holds
 * it, call `touch` when the person changes it, and put it all in a KeepFocus.
 */
export function useFormReset<Element extends HTMLElement, Value>(value: Value) {
  const ref = React.useRef<Element | null>(null)
  const [start, setStart] = React.useState<Start<Value>>({ key: 0, from: value, follows: false, again: false })

  let current = start
  if (start.again || (start.follows && !same(start.from, value))) {
    current = { key: start.key + 1, from: value, follows: true, again: false }
    setStart(current)
  }

  React.useEffect(() => {
    const page = document
    const restart = (event: Event) => {
      const node = ref.current
      if (!node || event.defaultPrevented) return
      const form = event.target as HTMLFormElement
      // A control may belong to another form than the one around it (`form="…"`).
      const own = node.querySelector('input')?.form
      if (own ? own !== form : !form.contains(node)) return
      setStart((was) => ({ ...was, again: true }))
    }
    page.addEventListener('reset', restart)
    return () => page.removeEventListener('reset', restart)
  }, [])

  const touch = React.useCallback(() => setStart((was) => (was.follows ? { ...was, follows: false } : was)), [])

  return { key: current.key, from: current.from, ref, touch }
}

interface KeepFocusProps {
  /** The key of what is inside: with a new one, it is drawn anew. */
  drawn: number
  within: React.RefObject<HTMLElement | null>
  children: React.ReactNode
}

/**
 * Hands focus on when a control that has it is drawn anew: to what is in its
 * place now, without scrolling. A class, because only a class is asked just
 * before the page changes, whatever moved focus there and however late.
 */
export class KeepFocus extends React.Component<KeepFocusProps> {
  getSnapshotBeforeUpdate(before: KeepFocusProps): number | null {
    const node = before.within.current
    if (before.drawn === this.props.drawn || !node) return null
    const { activeElement } = node.ownerDocument
    return node.contains(activeElement) ? focusable(node).indexOf(activeElement as HTMLElement) : null
  }

  componentDidUpdate(_before: KeepFocusProps, _state: unknown, place: number | null) {
    if (place === null) return
    // Once React is done: Base UI's radios count themselves in an update of their own, and one focused
    // before that takes the whole group out of the tab order.
    queueMicrotask(() => {
      const node = this.props.within.current
      if (!node) return
      const { activeElement, body } = node.ownerDocument
      if (activeElement !== null && activeElement !== body) return
      const successor = focusable(node)[place] ?? node
      successor.focus({ preventScroll: true })
    })
  }

  render() {
    return this.props.children
  }
}
