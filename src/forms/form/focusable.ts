const FOCUSABLE = [
  'a[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
]
  .map((selector) => `${selector}:not([aria-hidden="true"])`)
  .join()

/** What can take focus inside an element, in the order of the page: also what cannot just now, so that a place in the list keeps its meaning. */
export function focusable(within: Element): HTMLElement[] {
  return Array.from(within.querySelectorAll<HTMLElement>(FOCUSABLE))
}
