'use client'

import * as React from 'react'

import type { TextRange } from './ranges'

/** What an Annotated Text tells the Text Toolbar in it. */
export interface TextSelectionValue {
  /** The words selected, kept while the toolbar is used. */
  range: TextRange | null
  /** The toolbar's element: a press in it lets nothing go, and Alt+F10 goes to it. */
  toolbar: React.RefObject<HTMLElement | null>
  /** Back from the toolbar to the text, the words still selected. */
  goBack: () => void
}

/** Provided by Annotated Text. */
export const TextSelectionContext = React.createContext<TextSelectionValue | null>(null)
TextSelectionContext.displayName = 'TextSelectionContext'

/** Provided by Annotated Text: called with a margin note's `about` as it goes, so that its words are not left highlighted. */
export const NoteGoneContext = React.createContext<((about: string) => void) | null>(null)
NoteGoneContext.displayName = 'NoteGoneContext'

/**
 * The words somebody has selected in the Annotated Text around this, or
 * `null`: for a control of your own in its Text Toolbar. They are kept while
 * the toolbar is pressed, so what is done with them is done with these.
 */
export function useTextRange(): TextRange | null {
  return React.useContext(TextSelectionContext)?.range ?? null
}
