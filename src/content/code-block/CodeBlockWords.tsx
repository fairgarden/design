'use client'

import * as React from 'react'

import type { Words } from '../../utils/words'

/*
 * The words of Code Block and Demo. The docs engine renders both from
 * inside its own components, where an app can't pass them props, so they
 * take their words from a provider above them: one per site, in the page's
 * language.
 */

/** What a copy wrote: the file's source, every file as Markdown, or the file's deep link. */
export interface CodeBlockCopy {
  kind: 'source' | 'markdown' | 'link'
  /** The file's name; a lone snippet has none. */
  file?: string
}

/** Every word Code Block and Demo show or announce. */
export interface CodeBlockWords {
  /** The file tabs' accessible name: "Files". */
  files: string
  /** The variant Select's accessible name: "Variant". */
  variant: string
  /** A `phone` demo's toggle that narrows its preview to a phone's width: "Phone Width". Without it, no toggle shows. */
  phone?: React.ReactNode
  /** The TS | JS switch's accessible name, and its item in the menu: "Transpile to JavaScript". */
  transform: string
  /** The busy status while the code switches: "Switching to JS…", from a function given the language. */
  switching: Words<[target: string]>
  /** The ⋮ menu's accessible name and tooltip: "More actions". */
  more: React.ReactNode
  /** The copy action: "Copy VolunteerShift.tsx source", from a function given the file, or "Copy code" without one. */
  copy: Words<[file: string | undefined]>
  /** The deep-link action: "Copy VolunteerShift.tsx link", from a function given the file. */
  copyLink: Words<[file: string | undefined]>
  /** The link to the hosted source: "View VolunteerShift.tsx source", from a function given the file. */
  viewSource: Words<[file: string | undefined]>
  /** The copy action for several files: "Copy all files as Markdown". */
  copyMarkdown: React.ReactNode
  /** The code controller's action: "Reset edits". */
  reset: React.ReactNode
  /** The window's toggle while it is closed: "Show all 48 lines", from a function given how many, where it is known. */
  showAll: Words<[lines: number | undefined]>
  /** The window's toggle while it is open: "Show fewer lines". */
  showFewer: React.ReactNode
  /** The toast after a copy: "VolunteerShift.tsx copied", from a function given what. */
  copied: Words<[copy: CodeBlockCopy]>
  /** The toast after a copy the browser refused: "Couldn't copy the link", from a function given what. */
  copyFailed: Words<[copy: CodeBlockCopy]>
  /** Why it failed, under it: "The browser didn't allow access to the clipboard." */
  copyFailedReason: React.ReactNode
}

const CodeBlockWordsContext = React.createContext<CodeBlockWords | null>(null)
CodeBlockWordsContext.displayName = 'CodeBlockWordsContext'

/** Props for CodeBlockWordsProvider. */
export interface CodeBlockWordsProviderProps {
  words: CodeBlockWords
  children?: React.ReactNode
}

/** Gives every Code Block and Demo below it their words. Place it once, in the docs site's layout. */
export function CodeBlockWordsProvider(props: CodeBlockWordsProviderProps) {
  return (
    <CodeBlockWordsContext.Provider value={props.words}>
      {props.children}
    </CodeBlockWordsContext.Provider>
  )
}

/** Internal to Code Block and Demo. Not exported from the index. */
export function useCodeBlockWords(): CodeBlockWords {
  const words = React.useContext(CodeBlockWordsContext)
  if (words === null) {
    throw new Error(
      '@fairgarden/design: Code Block and Demo take their words from a CodeBlockWordsProvider. Place one above them.',
    )
  }
  return words
}
