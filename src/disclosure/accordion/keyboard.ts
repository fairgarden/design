import type * as React from 'react'

/*
 * Arrow-key movement between accordion triggers. Base UI 1.8 dropped its
 * roving focus (Accordion.Root `loopFocus` is now a no-op), so the Root's
 * keydown restores it: ArrowDown / ArrowUp (when horizontal, ArrowRight /
 * ArrowLeft, the other way round in right-to-left layouts) move to the next /
 * previous enabled trigger, wrapping; Home and End go to the first and last.
 * Triggers inside a nested accordion's panel are left to that accordion.
 */
export function moveAccordionFocus(
  event: React.KeyboardEvent<HTMLElement>,
  orientation: 'vertical' | 'horizontal' = 'vertical',
) {
  const rtl = orientation === 'horizontal' && getComputedStyle(event.currentTarget).direction === 'rtl'
  const next = orientation === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
  const previous = orientation === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
  if (![next, previous, 'Home', 'End'].includes(event.key)) return
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

  const root = event.currentTarget
  const triggers = Array.from(root.querySelectorAll<HTMLElement>('[aria-expanded]')).filter(
    (trigger) => {
      const region = trigger.closest('[role="region"]')
      return !region || !root.contains(region)
    },
  )
  const index = triggers.indexOf(event.target as HTMLElement)
  if (index === -1) return

  const enabled = triggers.filter(
    (trigger) =>
      !trigger.hasAttribute('data-disabled') &&
      trigger.getAttribute('aria-disabled') !== 'true' &&
      !(trigger as HTMLButtonElement).disabled,
  )
  if (enabled.length === 0) return

  let target: HTMLElement | undefined
  if (event.key === 'Home') target = enabled[0]
  else if (event.key === 'End') target = enabled[enabled.length - 1]
  else {
    const step = event.key === next ? 1 : -1
    for (let i = 1; i <= triggers.length && !target; i += 1) {
      const candidate = triggers[(index + step * i + triggers.length) % triggers.length]
      if (enabled.includes(candidate)) target = candidate
    }
  }
  if (!target) return
  event.preventDefault()
  target.focus()
}
