'use client'

import * as React from 'react'

import { useMergedRef } from '../../utils/assignRef'
import { cx } from '../../utils/className'
import { onDockedFoot } from '../../utils/dockedFoot'
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'
import { MarkContext, type MarkContextValue } from '../mark/context'
import { NOTE, PARAGRAPH } from './attributes'
import { bringClear } from './bringClear'
import { bringMarginNote } from './bringMarginNote'
import { NoteGoneContext, TextSelectionContext, type TextSelectionValue } from './context'
import { domRanges, selectedRange, selectsIn, type TextRange, type TextRangePlace } from './ranges'
import styles from './annotated-text.module.css'

/*
 * Annotated Text (§12.30) [D280]: the region round one or more texts people
 * say something about. It finds the words somebody selects and keeps them
 * while the Text Toolbar (§9.20) is used, holds the ones being written about,
 * and says which marks are being read.
 *
 * Implementation (CSS Modules)
 * - Module: annotated-text.module.css; no CVA function: it draws nothing.
 *   The words held are painted by the CSS Custom Highlight API
 *   (utils/highlights.css), which leaves the page's text as it is: drawing
 *   them as `mark` would rebuild it under a live selection and lose that.
 * - States: none of its own; it gives the marks in it theirs (§12.29), and
 *   the notes beside it (MarginNotes.tsx): the one somebody last went into is
 *   at the front, its words highlighted.
 * - Without scripting it is a plain `div`: the marks are in the HTML, and the
 *   way to say something is the app's control beside each paragraph.
 * - Scope: none. Container: none.
 */

const NONE: ReadonlySet<string> = new Set()

/** How long a selection has to stay as it is to be meant: a phone's own handles say nothing to the page of somebody letting go of them. */
const SETTLED_MS = 200

/** And how long on touch before the page moves for it: by then nobody has hold of a handle, whose words would move from under the finger. */
const RESTS_MS = 800

/** How long after somebody asks for something the panel for it can take to be there, and as tall as it will be. */
const OPENING_MS = 500

/** How a touch ends. */
const ENDS = ['touchend', 'touchcancel'] as const

/** The name the held words are painted by (utils/highlights.css). */
const HELD = 'fgd-held'

/** The regions on the page: a selection that has words of two of them is about neither. */
const regions = new Set<Element>()

/** The words selected in one region, and in no other. */
function rangeAlone(root: Element): TextRange | null {
  const selection = document.getSelection()
  const range = selectedRange(root, selection)
  return range !== null && [...regions].some((other) => other !== root && !other.contains(root) && !root.contains(other) && selectsIn(other, selection)) ? null : range
}

/** The ids of the marks an event is on: none on a link or a control in them, which has its own answer. */
function marksAt(target: EventTarget | null): readonly string[] {
  if (!(target instanceof Element) || target.closest('a, button')) return []
  return target.closest('mark[data-fgd-marks]')?.getAttribute('data-fgd-marks')?.split(' ') ?? []
}

/** The ids of what a pointer is on: marks, or the one a note beside the text is about, whose words then light up. */
function pointedAt(target: EventTarget | null): readonly string[] {
  const note = target instanceof Element ? target.closest(`[${NOTE}]`)?.getAttribute(NOTE) : null
  return note != null ? [note] : marksAt(target)
}

/** The same set again when it holds the same ids, so nothing is drawn anew. */
const setOf = (ids: readonly string[]) => (was: ReadonlySet<string>) => {
  if (was.size === ids.length && ids.every((id) => was.has(id))) return was
  return ids.length === 0 ? NONE : new Set(ids)
}

/** Whether anything is selected on the page. */
const isSelecting = () => document.getSelection()?.isCollapsed === false

/** Props for AnnotatedText: `div` props, what is selected, held and read, and what a press on a mark does. */
export type AnnotatedTextProps = React.ComponentPropsWithRef<'div'> & {
  /**
   * Called with the words somebody selects, once they stay as they are for a
   * moment, and with `null` once they are let go. A TextToolbar inside needs
   * none of this.
   */
  onRangeChange?: (range: TextRange | null) => void
  /**
   * The words something is being written about: painted for as long as they
   * are given, since the browser drops a selection as focus goes to a field.
   * A browser that can't paints nothing, so show the `words` beside the field
   * too.
   */
  held?: TextRangePlace | null
  /**
   * The ids of the marks being read, such as those of an open thread. The one
   * whose MarginNote is at the front is among them by itself.
   */
  current?: readonly string[]
  /**
   * What a press on a mark does, with the ids of every mark under it: open
   * what was said. For a pointer only, so the same is to be reached from a
   * link or a button beside the paragraph. While a MarginNote about one of
   * them shows, the press brings that to the front, and this isn't called.
   */
  onMarkPress?: (ids: string[]) => void
  /**
   * In an AppLayout, keeps the column a DockedPanel takes beside the page,
   * from 1280 px, so that opening one moves no word. Default `true`. `false`
   * leaves a `wide` page its whole width, and the panel lies over its end.
   */
  panelArea?: boolean
}

/**
 * The region round texts people comment on: Text Diffs with a
 * `source`, or your own elements with `textSource` and `textParagraph`. Put a
 * `TextToolbar` first in it for what can be done with selected words.
 */
export function AnnotatedText(props: AnnotatedTextProps) {
  const { onRangeChange, held, current, onMarkPress, panelArea = true, className, children, ref, ...rest } = props
  const root = React.useRef<HTMLDivElement | null>(null)
  const setRoot = useMergedRef<HTMLDivElement>(ref, root)
  const toolbar = React.useRef<HTMLElement | null>(null)

  const [range, setRange] = React.useState<TextRange | null>(null)
  const [over, setOver] = React.useState(NONE)
  const [down, setDown] = React.useState(NONE)
  /** The note beside the text that is at the front: the last one somebody went into. */
  const [note, setNote] = React.useState<string | null>(null)
  const noteGone = React.useCallback((about: string) => setNote((was) => (was === about ? null : was)), [])

  const latest = React.useRef({ range, onRangeChange, held, current })
  useIsoLayoutEffect(() => {
    latest.current = { range, onRangeChange, held, current }
  })

  /** The fingers on the page; and whether it was a finger, the last time somebody pressed it. */
  const fingers = React.useRef(0)
  const byTouch = React.useRef(false)

  /** Where focus was, and what was selected, as somebody went to the toolbar by keyboard: for as long as focus is in it. */
  const cameFrom = React.useRef<{ focus: Element | null; selected: Range | null } | null>(null)
  const goBack = React.useCallback(() => {
    const from = cameFrom.current
    cameFrom.current = null
    const page = root.current?.ownerDocument
    if (!page) return
    if (from?.focus instanceof HTMLElement && from.focus !== page.body && from.focus.isConnected) from.focus.focus({ preventScroll: true })
    else if (page.activeElement instanceof HTMLElement) page.activeElement.blur()
    // Not every browser leaves a selection alone as focus moves.
    const selection = page.getSelection()
    if (from?.selected && selection?.isCollapsed !== false) {
      selection?.removeAllRanges()
      selection?.addRange(from.selected)
    }
  }, [])

  React.useEffect(() => {
    const node = root.current!
    let timer: number | undefined
    // While a mouse button is down the selection is being made; while the toolbar is pressed it is being used.
    let [selecting, using] = [false, false]
    const look = () => {
      const next = rangeAlone(node)
      const was = latest.current.range
      if (next === null ? was === null : was !== null && same(was, next)) return
      setRange(next)
      latest.current.onRangeChange?.(next)
    }
    const changed = () => {
      window.clearTimeout(timer)
      // A press on a mark that turns into a selection was not one.
      if (isSelecting()) setDown(NONE)
      if (!selecting && !using && fingers.current === 0) timer = window.setTimeout(look, SETTLED_MS)
    }
    const isInToolbar = (target: EventTarget | null) => target instanceof Node && toolbar.current?.contains(target) === true
    const pressed = (event: PointerEvent) => {
      const inToolbar = isInToolbar(event.target)
      using = inToolbar
      byTouch.current = event.pointerType === 'touch'
      // A pen as well as a mouse: they say when they are let go of.
      selecting = !inToolbar && event.pointerType !== 'touch' && event.button === 0
      if (using || selecting) window.clearTimeout(timer)
    }
    const released = () => {
      if (!selecting && !using) return
      selecting = false
      using = false
      changed()
    }
    // A finger is followed by its touches: the browser cancels its pointer as it takes a long press for itself, with the finger still down.
    // They are heard on what it is on, too: if that is gone from the page before it lifts, they reach nothing else.
    const under = new Set<EventTarget>()
    const letGo = () => {
      for (const target of under) for (const name of ENDS) target.removeEventListener(name, touched as EventListener)
      under.clear()
    }
    const touched = (event: TouchEvent) => {
      fingers.current = event.touches.length
      if (event.type === 'touchstart' && event.target) {
        under.add(event.target)
        for (const name of ENDS) event.target.addEventListener(name, touched as EventListener)
      }
      if (fingers.current > 0) return window.clearTimeout(timer)
      letGo()
      changed()
    }
    // Chromium's own third click stops at the first word that is only read out, before a change or a mark.
    const clicked = (event: MouseEvent) => {
      // With Shift it is about what was selected before too, and each browser has its own way with that.
      if (event.detail < 3 || event.shiftKey || event.defaultPrevented || !(event.target instanceof Element) || event.target.closest('button, input, textarea')) return
      const paragraph = event.target.closest(`[${PARAGRAPH}]`)
      if (paragraph) document.getSelection()?.selectAllChildren(paragraph)
    }
    const focused = (event: FocusEvent) => {
      if (!isInToolbar(event.target)) cameFrom.current = null
      else if (!isInToolbar(event.relatedTarget)) cameFrom.current = { focus: event.relatedTarget as Element | null, selected: selectionNow() }
      const into = event.target instanceof Element ? event.target.closest(`[${NOTE}]`) : null
      if (into && node.contains(into)) setNote(into.getAttribute(NOTE))
    }
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'F10' || !event.altKey || event.defaultPrevented || !latest.current.range) return
      const first = toolbar.current?.querySelector<HTMLElement>('button:not([aria-disabled="true"], :disabled), a[href], input')
      if (!first) return
      event.preventDefault()
      const from = { focus: document.activeElement, selected: selectionNow() }
      first.focus({ preventScroll: true })
      cameFrom.current = from
    }
    regions.add(node)
    document.addEventListener('selectionchange', changed)
    // Before anything on the page can stop them.
    document.addEventListener('pointerdown', pressed, true)
    document.addEventListener('pointerup', released, true)
    document.addEventListener('pointercancel', released, true)
    document.addEventListener('touchstart', touched, { capture: true, passive: true })
    for (const name of ENDS) document.addEventListener(name, touched, true)
    document.addEventListener('focusin', focused)
    document.addEventListener('keydown', key)
    node.addEventListener('click', clicked)
    // Words selected before the page's JavaScript was there.
    changed()
    return () => {
      regions.delete(node)
      window.clearTimeout(timer)
      document.removeEventListener('selectionchange', changed)
      document.removeEventListener('pointerdown', pressed, true)
      document.removeEventListener('pointerup', released, true)
      document.removeEventListener('pointercancel', released, true)
      document.removeEventListener('touchstart', touched, true)
      for (const name of ENDS) document.removeEventListener(name, touched, true)
      letGo()
      document.removeEventListener('focusin', focused)
      document.removeEventListener('keydown', key)
      node.removeEventListener('click', clicked)
    }
  }, [])

  // After every draw: the text the words are in may be new.
  React.useEffect(() => {
    if (!held || !root.current || typeof Highlight === 'undefined' || !CSS.highlights) return undefined
    const ranges = domRanges(root.current, held)
    const all = CSS.highlights.get(HELD) ?? new Highlight()
    for (const one of ranges) all.add(one)
    CSS.highlights.set(HELD, all)
    return () => {
      for (const one of ranges) all.delete(one)
    }
  })

  // What it is about now is brought clear of what comes over it, a bar at the window's foot or its top, or a panel: as that opens, and
  // not again, for where they scroll to from there is theirs to say.
  const about = held
    ? `held ${held.source} ${held.first}:${held.from}-${held.last}:${held.to}`
    : current !== undefined && current.length > 0
      ? `read ${current.join(' ')}`
      : range
        ? 'selected'
        : undefined
  React.useEffect(() => {
    if (about === undefined) return undefined
    const bring = () => {
      const node = root.current
      if (!node || fingers.current > 0) return
      const { held: words, current: ids, range: selected } = latest.current
      const reading = [...node.querySelectorAll('mark[data-fgd-marks]')].filter((mark) => marksAt(mark).some((id) => ids?.includes(id)))
      const place = words ?? (reading.length > 0 ? null : selected)
      bringClear(
        place ? domRanges(node, place).flatMap((one) => [...one.getClientRects()]) : reading.flatMap((mark) => [...mark.getClientRects()]),
        coverOf(toolbar.current)
      )
    }
    if (about === 'selected' && byTouch.current) {
      const at = window.scrollY
      let timer = 0
      const rest = () => {
        window.clearTimeout(timer)
        timer = window.setTimeout(() => {
          if (fingers.current > 0) return rest()
          document.removeEventListener('selectionchange', rest)
          // They have scrolled themselves since, to where they want it.
          if (window.scrollY === at) bring()
        }, RESTS_MS)
      }
      document.addEventListener('selectionchange', rest)
      rest()
      return () => {
        window.clearTimeout(timer)
        document.removeEventListener('selectionchange', rest)
      }
    }
    const until = performance.now() + OPENING_MS
    const stop = onDockedFoot(() => {
      if (performance.now() < until) bring()
    })
    const frame = requestAnimationFrame(bring)
    return () => {
      stop()
      cancelAnimationFrame(frame)
    }
  }, [about])

  const pressable = onMarkPress !== undefined
  const marks = React.useMemo<MarkContextValue>(
    () => ({ current: current === undefined && note === null ? NONE : new Set([...(current ?? []), ...(note === null ? [] : [note])]), over, down, pressable }),
    [current, note, over, down, pressable]
  )
  const selection = React.useMemo<TextSelectionValue>(() => ({ range, toolbar, goBack }), [range, goBack])
  const answers = pressable
    ? {
        onClick: (event: React.MouseEvent<HTMLDivElement>) => {
          rest.onClick?.(event)
          const ids = marksAt(event.target)
          // Not at the end of selecting some words.
          if (ids.length > 0 && !event.defaultPrevented && !isSelecting() && !bringMarginNote(ids)) onMarkPress([...ids])
        },
        onPointerOver: (event: React.PointerEvent<HTMLDivElement>) => {
          rest.onPointerOver?.(event)
          if (event.pointerType !== 'touch') setOver(setOf(pointedAt(event.target)))
        },
        onPointerLeave: (event: React.PointerEvent<HTMLDivElement>) => {
          rest.onPointerLeave?.(event)
          setOver(NONE)
          setDown(NONE)
        },
        onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
          rest.onPointerDown?.(event)
          if (event.button === 0) setDown(setOf(marksAt(event.target)))
        },
        onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => {
          rest.onPointerUp?.(event)
          setDown(NONE)
        },
        onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => {
          rest.onPointerCancel?.(event)
          setDown(NONE)
        },
      }
    : null

  return (
    <TextSelectionContext.Provider value={selection}>
      <MarkContext.Provider value={marks}>
        <NoteGoneContext.Provider value={noteGone}>
          <div {...rest} {...answers} data-fgd-panel-area={panelArea ? '' : undefined} ref={setRoot} className={cx(styles.base, className)}>
            {children}
          </div>
        </NoteGoneContext.Provider>
      </MarkContext.Provider>
    </TextSelectionContext.Provider>
  )
}

/** What is selected now, to select it again. */
function selectionNow(): Range | null {
  const selection = document.getSelection()
  return selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null
}

/** How much of the window's top a toolbar takes, once it stands there and not in the text. */
function coverOf(tools: HTMLElement | null): number {
  const bar = tools?.closest('[data-fgd-text-toolbar]')
  if (!bar || getComputedStyle(bar).position !== 'sticky') return 0
  const { top, bottom } = bar.getBoundingClientRect()
  return top < 1 ? bottom : 0
}

/** Whether two ranges are the same words in the same place. */
function same(a: TextRange, b: TextRange): boolean {
  return a.source === b.source && a.first === b.first && a.last === b.last && a.from === b.from && a.to === b.to && a.words === b.words
}
