'use client'

import * as React from 'react'

/*
 * Internal: marks a control whose press has ended, so its module can tell a
 * press from what follows it. The nearest control around the press carries
 * `data-released` from the moment the press ends until `:active` is gone, and
 * for at least two frames. Two things need it:
 * - A press that brings about a state [D271]. A touch browser reports a tap's
 *   `:active` with its click, and holds it for some 150 ms after the new state
 *   has landed; without the mark a Toggle just turned on would then show
 *   itself pressed toward off. Two-way controls look pressed only while
 *   `:active:not([data-released])`.
 * - A press that swaps fill and ink as a pair [D205]. Its release lands on
 *   `:hover` like a hover-in, which should fade; marked, the module drops the
 *   transitions, so no frame shows the ink over a fill of its own tone.
 *
 * One set of listeners serves the page. Without scripting nothing here ever
 * changes state, so nothing is missing. Not exported from any index.
 */

/** The attribute a control carries after a press on it ends. */
export const RELEASED_ATTRIBUTE = 'data-released'

/** What can carry the mark. A row that isn't one of these elements says so with `data-press`. */
const CONTROL = 'button, a, label, [role="button"], [data-press]'

/** The controls carrying the mark, each with the frame that will look at it next. */
const marked = new Map<Element, number>()

function control(target: EventTarget | null): Element | null {
  return target instanceof Element ? target.closest(CONTROL) : null
}

function unmark(element: Element) {
  const frame = marked.get(element)
  if (frame === undefined) return
  cancelAnimationFrame(frame)
  marked.delete(element)
  element.removeAttribute(RELEASED_ATTRIBUTE)
}

function mark(element: Element | null) {
  if (!element) return
  unmark(element)
  element.setAttribute(RELEASED_ATTRIBUTE, '')
  let frames = 0
  const look = () => {
    frames += 1
    if (frames >= 2 && !element.matches(':active')) unmark(element)
    else marked.set(element, requestAnimationFrame(look))
  }
  marked.set(element, requestAnimationFrame(look))
}

/** Where the press in progress began: the pointer may lift outside it, which still ends `:active`. */
let pressed: Element | null = null

function onPointerDown(event: PointerEvent) {
  pressed = control(event.target)
  if (pressed) unmark(pressed)
}

function onPointerEnd() {
  mark(pressed)
  pressed = null
}

function onKeyUp(event: KeyboardEvent) {
  if (event.key === ' ' || event.key === 'Enter') mark(control(event.target))
}

// A tap's `:active` can arrive only now, more than two frames after the pointer lifted.
function onClick(event: MouseEvent) {
  mark(control(event.target))
}

let users = 0

function listen() {
  // On the window and in the capture phase: before the press is acted on, whatever stops the event later.
  window.addEventListener('pointerdown', onPointerDown, true)
  window.addEventListener('pointerup', onPointerEnd, true)
  window.addEventListener('pointercancel', onPointerEnd, true)
  window.addEventListener('keyup', onKeyUp, true)
  window.addEventListener('click', onClick, true)
}

function stop() {
  window.removeEventListener('pointerdown', onPointerDown, true)
  window.removeEventListener('pointerup', onPointerEnd, true)
  window.removeEventListener('pointercancel', onPointerEnd, true)
  window.removeEventListener('keyup', onKeyUp, true)
  window.removeEventListener('click', onClick, true)
  marked.forEach((_, element) => unmark(element))
}

/** Marks the page's controls `data-released` as presses on them end, while any component using it is mounted. */
export function useReleaseMark(): void {
  React.useEffect(() => {
    users += 1
    if (users === 1) listen()
    return () => {
      users -= 1
      if (users === 0) stop()
    }
  }, [])
}
