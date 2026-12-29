import * as React from 'react'

import { useMergedRef } from '../../utils/assignRef'

type TextAreaProps = React.ComponentPropsWithRef<'textarea'>

/** Where the cursor is in a textarea, and what it said then. */
interface Cursor {
  box: HTMLTextAreaElement
  text: string
  start: number
  end: number
  direction: HTMLTextAreaElement['selectionDirection']
}

function cursorNow(): Cursor | null {
  if (typeof document === 'undefined') return null
  const box = document.activeElement
  if (!(box instanceof HTMLTextAreaElement)) return null
  return { box, text: box.value, start: box.selectionStart, end: box.selectionEnd, direction: box.selectionDirection }
}

/** Puts the cursor of a box back where it was, unless the words changed. */
function putBack(own: HTMLTextAreaElement | null, cursor: Cursor | null) {
  if (cursor === null || cursor.box !== own) return
  const { box, text, start, end, direction } = cursor
  if (box.value !== text || (box.selectionStart === start && box.selectionEnd === end)) return
  box.setSelectionRange(start, end, direction)
}

/**
 * Has the box somebody is in put its cursor back in the same step as React
 * writes its words again, while the page's script takes the page over. At the
 * end of that would be too late: a key can come before it, and would land in
 * front of the words. The box gets the browser's own `defaultValue` back once
 * it is taken over. Another box somebody is in at that moment keeps this one,
 * which does nothing there but keep the cursor. Setting its `value` would hold
 * the cursor too, but then the browser takes the words for typed ones: it shows
 * no newer ones of the app's, and brings the old ones back on a page opened
 * again.
 */
function hold() {
  const box = cursorNow()?.box
  if (!box || Object.hasOwn(box, 'defaultValue')) return
  const words = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'defaultValue')!
  Object.defineProperty(box, 'defaultValue', {
    configurable: true,
    enumerable: true,
    get: () => words.get!.call(box) as string,
    set(next: string) {
      const cursor = cursorNow()
      words.set!.call(box, next)
      putBack(box, cursor)
    },
  })
}

/**
 * The same words as a list of one. As React takes over the page it writes a
 * textarea's words into it again if they are the very ones the page was sent
 * with, over what somebody has typed by then. It compares them as they are,
 * and a list is never the same as its words, though it reads the same. Not on
 * the server, which would lose an empty first line of a list.
 */
function asSent<Text extends TextAreaProps['value']>(text: Text): Text | readonly string[] {
  return text == null || typeof document === 'undefined' ? text : [String(text)]
}

interface KeepCursorProps {
  box: React.RefObject<HTMLTextAreaElement | null>
  children: React.ReactNode
}

/**
 * Keeps the cursor's place. React sets a textarea's default again every time it
 * draws it, also on focus, and for as long as nobody has typed in it the
 * browser then moves the cursor out of its place. A class, because only a class
 * is asked just before the page changes.
 */
class KeepCursor extends React.Component<KeepCursorProps> {
  constructor(props: KeepCursorProps) {
    super(props)
    hold()
  }

  componentDidMount() {
    if (this.props.box.current) Reflect.deleteProperty(this.props.box.current, 'defaultValue')
  }

  getSnapshotBeforeUpdate(): Cursor | null {
    return cursorNow()
  }

  componentDidUpdate(_before: unknown, _state: unknown, cursor: Cursor | null) {
    putBack(this.props.box.current, cursor)
  }

  render() {
    return this.props.children
  }
}

/** Internal: a textarea that keeps what is typed in it before the page has its script, and the cursor's place. */
export function TextArea({ value, defaultValue, ref, ...props }: TextAreaProps) {
  const box = React.useRef<HTMLTextAreaElement | null>(null)
  const mergedRef = useMergedRef(ref, box)

  return (
    <KeepCursor box={box}>
      <textarea {...props} ref={mergedRef} value={asSent(value)} defaultValue={asSent(defaultValue)} />
    </KeepCursor>
  )
}
