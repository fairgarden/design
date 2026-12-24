/** Room for a field's focus ring, and its button to show that it goes on. */
const SPARE = 24

/** Less than this at the window's foot is the browser's own bar, or what the device draws there, and no keyboard. */
const KEYBOARD_MIN = 100

/** The nearest thing round an element that scrolls, up to a panel. */
function scrollerOf(element: Element, panel: Element): Element | null {
  for (let box = element.parentElement; box && box !== panel.parentElement; box = box.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(box).overflowY)) return box
  }
  return null
}

/**
 * Scrolls a panel, and never the page, so that a field in it is seen: all of
 * it, or its top, where what is over it is long or the panel low.
 */
export function showField(panel: HTMLElement, field: Element): void {
  const scroller = scrollerOf(field, panel)
  if (!scroller) return
  const [box, room] = [field.getBoundingClientRect(), scroller.getBoundingClientRect()]
  const under = box.bottom + SPARE - room.bottom
  if (under > 0) scroller.scrollTop += Math.min(under, box.top - SPARE - room.top)
}

/**
 * Keeps a panel at the window's foot on top of an on-screen keyboard, which
 * phones lay over the page and whatever is fixed to its foot. It says by how
 * much on the panel, `--docked-lift`, and how much of the window is left,
 * `--docked-room`; the stylesheet does the rest. Only while somebody writes
 * in the panel, and not while they have zoomed in, when what they see is no
 * measure of the window. Gives back what ends it.
 */
export function liftOverKeyboard(panel: HTMLElement): () => void {
  const page = panel.ownerDocument
  const seen = page.defaultView?.visualViewport
  if (!seen) return () => {}
  let lift = 0
  const settle = () => {
    const box = page.activeElement
    const writing = box !== null && panel.contains(box) && box.matches('textarea, input, [contenteditable="true"]')
    // Its foot, were it not lifted, against the last line that is seen.
    const under = panel.getBoundingClientRect().bottom + lift - (seen.offsetTop + seen.height)
    const next = writing && seen.scale === 1 && under >= KEYBOARD_MIN ? Math.round(under) : 0
    if (next === lift) return
    lift = next
    if (lift === 0) {
      panel.style.removeProperty('--docked-lift')
      panel.style.removeProperty('--docked-room')
    } else {
      panel.style.setProperty('--docked-lift', `${lift}px`)
      panel.style.setProperty('--docked-room', `${Math.round(seen.height)}px`)
    }
    // It is lower now, or taller: what somebody writes in stays seen.
    if (writing) showField(panel, box)
  }
  seen.addEventListener('resize', settle)
  seen.addEventListener('scroll', settle)
  panel.addEventListener('focusin', settle)
  panel.addEventListener('focusout', settle)
  return () => {
    seen.removeEventListener('resize', settle)
    seen.removeEventListener('scroll', settle)
    panel.removeEventListener('focusin', settle)
    panel.removeEventListener('focusout', settle)
  }
}
