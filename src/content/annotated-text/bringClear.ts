import { dockedFootHeight } from '../../utils/dockedFoot'

/** How far words are kept from what is docked at the window's edges. */
const CLEAR = 16
/** What may be docked at its top, a bar or a line of contents, and the same again. */
const TOP = 57 + CLEAR

/**
 * Scrolls the page so that some words are clear of what has come over them at
 * the window's foot, or at its top, where `cover` is how much of it a bar
 * takes. As far as that takes, and no further than their other end stays
 * clear. Of words that begin above the window, which somebody has scrolled
 * past, it is the last line that is kept in sight. Nothing, while nothing
 * lies over them, or none of them are in the window: the rest of what
 * somebody selected can be, in another text.
 */
export function bringClear(rects: readonly DOMRect[], cover = 0): void {
  if (!rects.some((rect) => rect.bottom > 0 && rect.top < window.innerHeight)) return
  const end = window.innerHeight - dockedFootHeight()
  const top = Math.min(...rects.map((rect) => rect.top))
  const last = rects.reduce((one, other) => (other.bottom > one.bottom ? other : one))
  const seenFrom = rects.some((rect) => rect.bottom <= 0) ? last.top : top
  const covered = last.bottom + CLEAR - end
  if (end < window.innerHeight && covered > 0) {
    const by = Math.min(covered, top - Math.max(TOP, cover > 0 ? cover + CLEAR : 0))
    if (by > 0) window.scrollBy({ top: by })
  } else if (seenFrom < cover) {
    const by = Math.min(cover + CLEAR - seenFrom, -covered)
    if (by > 0) window.scrollBy({ top: -by })
  }
}
