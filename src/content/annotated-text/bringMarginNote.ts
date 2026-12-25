import { NOTE } from './attributes'

/**
 * Brings the note about one of these marks to the front, with focus in it, and
 * says whether there was one to be seen. For the control beside a paragraph:
 * where there is none, open the panel.
 */
export function bringMarginNote(ids: readonly string[]): boolean {
  for (const note of document.querySelectorAll<HTMLElement>(`[${NOTE}]`)) {
    if (!ids.includes(note.getAttribute(NOTE)!) || !note.checkVisibility({ visibilityProperty: true })) continue
    note.focus({ preventScroll: true })
    return true
  }
  return false
}
