import type { TextMark } from '../mark'
import { ASIDE, PARAGRAPH, TEXT } from './attributes'

/*
 * Between what somebody selects on the page and what an app keeps (§12.30)
 * [D280]: the words of a text by its name, its paragraphs' numbers and how
 * many characters into them, counted in the text as the app sent it. What is
 * in a paragraph and no part of its text (`data-fgd-aside`) counts nothing.
 */

/** Some words of a text: from somewhere in one of its paragraphs to somewhere in the same, or in a later one. */
export interface TextRange {
  /** Which text: its Text Diff's `source`, or what `textSource` was given. */
  source: string
  /** The paragraph it begins in, counted from 0. */
  first: number
  /** The paragraph it ends in. */
  last: number
  /** How many characters into the first it begins (UTF-16 units, as a string's `length` counts). */
  from: number
  /** How many characters into the last it ends. */
  to: number
  /**
   * What it reads, for people: a blank line between paragraphs, and without
   * what a Text Diff strikes out, unless that is all there is. The numbers
   * count that too.
   */
  words: string
}

/** Enough of a TextRange to find it on the page: a mark's place in a text, all of its paragraphs without a `from` or a `to`. */
export type TextRangePlace = Pick<TextRange, 'source'> & Pick<TextMark, 'first' | 'last' | 'from' | 'to'>

/** The pieces of text a paragraph is drawn in. */
function piecesOf(paragraph: Element): Text[] {
  const walker = paragraph.ownerDocument.createTreeWalker(paragraph, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) => {
    if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT
    // A skipped element's text is still walked; a rejected one's is not.
    return (node as Element).hasAttribute(ASIDE) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP
  })
  const pieces: Text[] = []
  while (walker.nextNode()) pieces.push(walker.currentNode as Text)
  return pieces
}

/** The paragraphs of a text, less those of a text inside it. */
const paragraphsOf = (text: Element) =>
  [...text.querySelectorAll<HTMLElement>(`[${PARAGRAPH}]`)].filter((paragraph) => paragraph.closest(`[${TEXT}]`) === text)

/** How many characters of a paragraph come before one end of a selection. */
function countedTo(pieces: readonly Text[], node: Node, offset: number): number {
  const end = node.ownerDocument!.createRange()
  end.setStart(node, offset)
  let counted = 0
  for (const piece of pieces) {
    if (piece === node) return counted + offset
    // The end is not after this piece: it is in something before it that is no text.
    if (end.comparePoint(piece, piece.length) > 0) return counted
    counted += piece.length
  }
  return counted
}

const BLANK = /\s/

/** What a selection has of one text, or nothing. */
function rangeIn(text: Element, range: Range): TextRange | null {
  const within = paragraphsOf(text).flatMap((paragraph) => {
    if (!range.intersectsNode(paragraph)) return []
    const pieces = piecesOf(paragraph)
    const seen = pieces.map(({ data }) => data).join('')
    let from = paragraph.contains(range.startContainer) ? countedTo(pieces, range.startContainer, range.startOffset) : 0
    let to = paragraph.contains(range.endContainer) ? countedTo(pieces, range.endContainer, range.endOffset) : seen.length
    while (from < to && BLANK.test(seen[from])) from += 1
    while (to > from && BLANK.test(seen[to - 1])) to -= 1
    if (to === from) return []
    // Each piece's part of it, and whether that is struck out.
    let counted = 0
    const parts = pieces.map((piece) => {
      const start = counted
      counted += piece.length
      return { words: seen.slice(Math.max(from, start), Math.max(from, start, Math.min(to, counted))), struck: piece.parentElement?.closest('del') != null }
    })
    return [{ index: Number(paragraph.getAttribute(PARAGRAPH)), from, to, parts }]
  })
  if (within.length === 0) return null
  const [start, end] = [within[0], within[within.length - 1]]
  const read = (struck: boolean) =>
    within
      .map(({ parts }) => parts.map((part) => (part.struck && !struck ? '' : part.words)).join('').trim())
      .filter((words) => words !== '')
      .join('\n\n')
  return {
    source: text.getAttribute(TEXT)!,
    first: start.index,
    last: end.index,
    from: start.from,
    to: end.to,
    words: read(false) || read(true),
  }
}

/** The page's selection as a range, if it is one. */
const rangeOf = (selection: Selection | null) => (selection && !selection.isCollapsed && selection.rangeCount > 0 ? selection.getRangeAt(0) : null)

/** What a selection has of each text inside `root`. */
const rangesIn = (root: Element, range: Range) => [...root.querySelectorAll(`[${TEXT}]`)].flatMap((text) => rangeIn(text, range) ?? [])

/** Whether a selection has any words of the texts inside `root`. */
export function selectsIn(root: Element, selection: Selection | null): boolean {
  const range = rangeOf(selection)
  return range !== null && rangesIn(root, range).length > 0
}

/**
 * The words somebody has selected in a text inside `root`, or none. Of a
 * selection that runs on into another text, only what is in the one it began
 * in; of one that begins and ends outside them, such as all of the page, the
 * text it goes over, if that is one. Blanks at either end are left out: a
 * double click takes one with it, and nobody means that.
 */
export function selectedRange(root: Element, selection: Selection | null): TextRange | null {
  const range = rangeOf(selection)
  if (!selection || !range) return null
  const textAt = (node: Node | null) => {
    if (!node || !root.contains(node)) return null
    const text = (node instanceof Element ? node : node.parentElement)?.closest(`[${TEXT}]`)
    return text && root.contains(text) ? text : null
  }
  const [began, ended] = [textAt(selection.anchorNode), textAt(selection.focusNode)]
  if (began || ended) return (began && rangeIn(began, range)) ?? (ended && rangeIn(ended, range))
  const all = rangesIn(root, range)
  return all.length === 1 ? all[0] : null
}

/** Where some words are on the page: a DOM range in each of their paragraphs, since one around them all would take in what is beside them. */
export function domRanges(root: Element, { source, first, last, from = 0, to = Infinity }: TextRangePlace): Range[] {
  const text = [...root.querySelectorAll(`[${TEXT}]`)].find((element) => element.getAttribute(TEXT) === source)
  if (!text) return []
  return paragraphsOf(text).flatMap((paragraph) => {
    const index = Number(paragraph.getAttribute(PARAGRAPH))
    if (index < first || index > last) return []
    const [begin, end] = [index === first ? from : 0, index === last ? to : Infinity]
    const range = paragraph.ownerDocument.createRange()
    let [counted, begun] = [0, false]
    for (const piece of piecesOf(paragraph)) {
      const after = counted + piece.length
      if (!begun && begin < after) {
        range.setStart(piece, Math.max(0, begin - counted))
        begun = true
      }
      if (begun && counted < end) range.setEnd(piece, Math.min(piece.length, end - counted))
      counted = after
    }
    return begun && !range.collapsed ? [range] : []
  })
}
