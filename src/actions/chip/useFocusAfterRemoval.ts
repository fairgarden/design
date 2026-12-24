import * as React from 'react'

import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'

/*
 * A remove button goes with the item it removes, and the browser then drops
 * focus on the body, so a keyboard starts again from the top of the page
 * (WCAG 2.4.3). When the focused one leaves its list, the next remove button
 * in that list takes focus, or the one before it when it was the last. Tied to
 * the leaving rather than the press, so an item the server removes a moment
 * later is handled the same way, and chosen once everything that leaves with
 * it has. With none left, where focus goes is the page's to say.
 *
 * Spread the result on the remove button.
 */
export function useFocusAfterRemoval() {
  const ref = React.useRef<HTMLButtonElement | null>(null)
  useIsoLayoutEffect(() => {
    return () => {
      // Read now, not when the item appeared: it may have become removable since, as an upload that finished.
      const button = ref.current
      const list = button?.closest('ul, ol, [role="list"], [role="group"]')
      if (!button || !list || button.ownerDocument.activeElement !== button) return
      const buttons = Array.from(list.querySelectorAll<HTMLButtonElement>('[data-removes]'))
      const index = buttons.indexOf(button)
      const nearest = [...buttons.slice(index + 1), ...buttons.slice(0, index).reverse()]
      queueMicrotask(() => {
        const { activeElement, body } = button.ownerDocument
        if (activeElement !== null && activeElement !== body) return
        nearest.find((other) => other.isConnected && !other.disabled)?.focus()
      })
    }
  }, [])
  return { ref, 'data-removes': '' } as const
}
