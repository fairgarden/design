import * as React from 'react'

import { watchSearchBar } from './searchBar'
import { useIsoLayoutEffect } from './useIsoLayoutEffect'

/*
 * What stands at the window's foot, one on another: what the browser lays
 * there itself (searchBar.ts), a docked panel, then a bar (for selected
 * words, or for picked rows), then a toast. Each says how tall it is, on the
 * page's root, and the next stands on that:
 *
 * - --fgd-docked-browser: what the browser has there, for the panel.
 * - --fgd-docked-panel: that and a docked panel, for the bar over it.
 * - --fgd-docked-foot: those and the bar, for the toast; and for the
 *   page, which keeps what it scrolls to clear of them and has as much room
 *   past its end (reset.css).
 * - --fgd-docked-cover: all of it, for the page, while a toast is there too.
 * - --fgd-docked-over: what of it the page needs room past its end for,
 *   where that is less. A sticky bar has a place of its own in the page. A
 *   toast that goes by itself gets none either: the page's end would move
 *   under the reader as it goes. And what the browser has there takes some
 *   only together with something that does.
 *
 * None is there while nothing is docked. A CSS Module can't share a
 * length this way by itself: how tall a panel is depends on what is in it.
 * Not exported from any index.
 */

type Level = 'panel' | 'bar' | 'toast'

interface Docked {
  level: Level
  height: number
  /** Whether the page needs no room past its end for it: a sticky bar, or a toast that goes by itself. */
  roomless: boolean
}

const docked = new Map<HTMLElement, Docked>()
const listeners = new Set<() => void>()

/** Looks again at each that is docked: one can come to the foot as what is under it does. */
const measures = new Set<() => void>()

/** What the browser has at the foot, in px, and as much of the device's own as a bar hangs by, since one on it does too. */
let browser = 0

/** How tall those at the foot are, up to a level; those the page needs room for alone, with `over`. */
function heightOf(levels: Level[], over = false) {
  let total = 0
  for (const level of levels) {
    total += Math.max(0, ...[...docked.values()].filter((one) => one.level === level && !(over && one.roomless)).map(({ height }) => height))
  }
  return total
}

function publish(root: HTMLElement) {
  const say = (name: string, height: number | null) => {
    if (height === null) root.style.removeProperty(name)
    else root.style.setProperty(name, `${height}px`)
  }
  const foot = browser + heightOf(['panel', 'bar'])
  const cover = dockedFootHeight()
  const roomy = heightOf(['panel', 'bar', 'toast'], true)
  const over = roomy === 0 ? 0 : browser + roomy
  say('--fgd-docked-browser', browser || null)
  say('--fgd-docked-panel', browser + heightOf(['panel']) || null)
  say('--fgd-docked-foot', foot || null)
  say('--fgd-docked-cover', cover === foot ? null : cover)
  say('--fgd-docked-over', over === foot ? null : over)
  for (const listener of listeners) listener()
}

/** How much of the window's foot is taken, in px. */
export const dockedFootHeight = () => browser + heightOf(['panel', 'bar', 'toast'])

/** Hears of every change to that, until the function it gives back is called. */
export function onDockedFoot(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** How many ask what the browser has there, and what ends the asking. */
let asking = 0
let endAsking: (() => void) | undefined

/**
 * Asks what the browser has at the foot, for as long as anything is docked:
 * and until that has gone, so that what leaves with it stays where it is on
 * its way out.
 */
function askBrowser(page: Document) {
  const root = page.documentElement
  const endIfDone = () => {
    if (asking > 0 || browser > 0) return
    endAsking?.()
    endAsking = undefined
  }
  asking += 1
  endAsking ??= watchSearchBar(page, (height) => {
    browser = height === 0 ? 0 : height + (Number.parseFloat(getComputedStyle(root).getPropertyValue('--fgd-safe-block-end-max')) || 0)
    publish(root)
    for (const measure of measures) measure()
    endIfDone()
  })
  return () => {
    asking -= 1
    endIfDone()
  }
}

/** Whether a sticky bar is at the foot now, and not at rest in the page where what it belongs to ends. */
function isStuck(node: HTMLElement, style: CSSStyleDeclaration) {
  const { top, bottom } = node.getBoundingClientRect()
  const foot = window.innerHeight - (Number.parseFloat(style.bottom) || 0)
  return top < foot && bottom >= foot - 1
}

/**
 * Says how tall an element at the foot is, for as long as it is `on` and
 * its styles have it there: they set `--docked-at: foot`, and anything else
 * where the element stands somewhere else. A sticky one counts only while it
 * is held at the foot. One that is `passing`, and goes by itself, leaves the
 * page's end as it is.
 */
export function useDockedFoot(ref: React.RefObject<HTMLElement | null>, level: Level, on: boolean, passing = false) {
  useIsoLayoutEffect(() => {
    const node = ref.current
    if (!on || !node) return undefined
    const root = node.ownerDocument.documentElement
    const measure = () => {
      const style = getComputedStyle(node)
      const inFlow = style.position === 'sticky'
      // What lifts it off the foot, an on-screen keyboard, is under the next one too.
      const lift = Number.parseFloat(style.getPropertyValue('--docked-lift')) || 0
      const isDocked = style.getPropertyValue('--docked-at').trim() === 'foot' && (!inFlow || isStuck(node, style))
      const height = isDocked ? node.offsetHeight + lift : 0
      if (docked.get(node)?.height === height) return
      docked.set(node, { level, height, roomless: inFlow || passing })
      publish(root)
    }
    const endAsk = askBrowser(node.ownerDocument)
    measures.add(measure)
    measure()
    const sizes = new ResizeObserver(measure)
    // Its own padding counts: that is where it keeps clear of the device's gesture bar.
    sizes.observe(node, { box: 'border-box' })
    // It can come to the foot, or be lifted off it, and be no other size.
    const styles = new MutationObserver(measure)
    styles.observe(node, { attributeFilter: ['style'] })
    window.addEventListener('resize', measure)
    // A sticky one comes to the foot and leaves it as what it is in scrolls, or grows and shrinks.
    if (getComputedStyle(node).position === 'sticky') {
      window.addEventListener('scroll', measure, { capture: true, passive: true })
      if (node.parentElement) sizes.observe(node.parentElement)
      sizes.observe(node.ownerDocument.body)
    }
    return () => {
      sizes.disconnect()
      styles.disconnect()
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, { capture: true })
      measures.delete(measure)
      docked.delete(node)
      publish(root)
      endAsk()
    }
  }, [ref, level, on, passing])
}
