/*
 * Touch to Search: Chrome on Android lays a bar over the window's foot for as
 * long as words on a page are selected, over whatever is docked there. It
 * says nothing of it to the page. No viewport unit, safe area, or visual
 * viewport changes, and a page can keep it away only from words that can't be
 * selected. So this goes by what brings it: that browser, and words selected.
 * Where somebody has turned it off, there is room for it all the same.
 * Not exported from any index.
 */

/** How tall it is at its tallest, in px: 70 for the bar and 40 for the row of suggestions that some people get in it. */
const TALLEST = 110

/** Past this many characters, or with no word among them, it doesn't come. */
const LONGEST = 1000
const WORD = /[\p{L}\p{N}_]/u

/** How long its room outlasts the words: until what was docked for them has gone, so that nothing drops on its way out. */
const OUTLASTS_MS = 500

const TOUCHES = ['touchstart', 'touchend', 'touchcancel'] as const

const FIELD = 'textarea, input, [contenteditable]:not([contenteditable="false"])'

/** What a browser made of Chromium says of itself, on a page served securely. */
type BrowserNavigator = Navigator & {
  userAgentData?: { platform: string; brands: readonly { brand: string }[] }
}

function isThere(page: Document) {
  const browser = (page.defaultView?.navigator as BrowserNavigator | undefined)?.userAgentData
  return browser?.platform === 'Android' && browser.brands.some(({ brand }) => brand === 'Google Chrome')
}

/** Whether the words selected on a page bring it: some, and in no text somebody edits. */
function isSearched(page: Document) {
  const selection = page.getSelection()
  if (!selection || selection.isCollapsed) return false
  const at = selection.anchorNode instanceof Element ? selection.anchorNode : selection.anchorNode?.parentElement
  if (at?.closest(FIELD)) return false
  const words = selection.toString()
  return words.length <= LONGEST && WORD.test(words)
}

/**
 * Says how much of the window's foot it takes, in px: at once, if it is
 * there already, and as it comes and goes. Gives back what ends it.
 */
export function watchSearchBar(page: Document, onChange: (height: number) => void): () => void {
  if (!isThere(page)) return () => {}
  let timer: number | undefined
  let height = 0
  let fingers = 0
  const say = (next: number) => {
    if (next === height) return
    height = next
    onChange(next)
  }
  const goes = () => {
    // Still pressed, though the phone has let go of the words: it is not to move from under the finger.
    if (page.querySelector('[data-fgd-text-toolbar="active"]')) timer = window.setTimeout(goes, OUTLASTS_MS)
    else say(0)
  }
  const look = () => {
    window.clearTimeout(timer)
    if (isSearched(page)) {
      // Not while a finger is on them: words in something docked would move from under it, and others be selected.
      if (fingers === 0) say(TALLEST)
    } else if (page.activeElement?.matches(FIELD)) {
      // Somebody has gone on to write: it has gone, and a keyboard comes.
      say(0)
    } else if (height > 0) {
      timer = window.setTimeout(goes, OUTLASTS_MS)
    }
  }
  const touched = (event: TouchEvent) => {
    fingers = event.touches.length
    look()
  }
  page.addEventListener('selectionchange', look)
  page.addEventListener('focusin', look)
  for (const name of TOUCHES) page.addEventListener(name, touched, { capture: true, passive: true })
  look()
  return () => {
    window.clearTimeout(timer)
    page.removeEventListener('selectionchange', look)
    page.removeEventListener('focusin', look)
    for (const name of TOUCHES) page.removeEventListener(name, touched, { capture: true })
  }
}
