import * as React from 'react'

import { useIsoLayoutEffect } from './useIsoLayoutEffect'

/*
 * What stands at the window's foot, one on another [D281]: a docked panel,
 * then the bar for selected words, then a toast. Each but the last says how
 * tall it is, on the page's root, and the next stands on that:
 *
 * - --fgd-docked-panel: a docked panel, for the bar over it.
 * - --fgd-docked-foot: all of it, for the toast; and for the page, which
 *   keeps what it scrolls to clear of it and has as much room past its end
 *   (reset.css).
 *
 * Neither is there while nothing is docked. A CSS Module can't share a
 * length this way by itself: how tall a panel is depends on what is in it.
 * Not exported from any index.
 */

type Level = 'panel' | 'bar'

const docked = new Map<HTMLElement, { level: Level; height: number }>()
const listeners = new Set<() => void>()

/** How tall what stands at the foot is, up to a level. */
function heightOf(...levels: Level[]) {
  let total = 0
  for (const level of levels) {
    total += Math.max(0, ...[...docked.values()].filter((one) => one.level === level).map(({ height }) => height))
  }
  return total
}

function publish(root: HTMLElement) {
  const say = (name: string, height: number) => {
    if (height > 0) root.style.setProperty(name, `${height}px`)
    else root.style.removeProperty(name)
  }
  say('--fgd-docked-panel', heightOf('panel'))
  say('--fgd-docked-foot', heightOf('panel', 'bar'))
  for (const listener of listeners) listener()
}

/** How much of the window's foot is taken, in px. */
export const dockedFootHeight = () => heightOf('panel', 'bar')

/** Hears of every change to that, until the function it gives back is called. */
export function onDockedFoot(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/**
 * Says how tall an element at the foot is, for as long as it is `on` and
 * its styles have it there: they set `--docked-at: foot`, and anything else
 * where the element stands somewhere else.
 */
export function useDockedFoot(ref: React.RefObject<HTMLElement | null>, level: Level, on: boolean) {
  useIsoLayoutEffect(() => {
    const node = ref.current
    if (!on || !node) return undefined
    const root = node.ownerDocument.documentElement
    const measure = () => {
      const style = getComputedStyle(node)
      // What lifts it off the foot, an on-screen keyboard, is under the next one too.
      const lift = Number.parseFloat(style.getPropertyValue('--docked-lift')) || 0
      const height = style.getPropertyValue('--docked-at').trim() === 'foot' ? node.offsetHeight + lift : 0
      if (docked.get(node)?.height === height) return
      docked.set(node, { level, height })
      publish(root)
    }
    measure()
    const sizes = new ResizeObserver(measure)
    // Its own padding counts: that is where it keeps clear of the device's gesture bar.
    sizes.observe(node, { box: 'border-box' })
    // It can come to the foot, or be lifted off it, and be no other size.
    const styles = new MutationObserver(measure)
    styles.observe(node, { attributeFilter: ['style'] })
    window.addEventListener('resize', measure)
    return () => {
      sizes.disconnect()
      styles.disconnect()
      window.removeEventListener('resize', measure)
      docked.delete(node)
      publish(root)
    }
  }, [ref, level, on])
}
