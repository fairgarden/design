'use client'

import * as React from 'react'

/** What the text around it tells a mark (§12.30): which are being read, and what a pointer is on. */
export interface MarkContextValue {
  /** The ids of the marks being read. */
  current: ReadonlySet<string>
  /** The ids of those a mouse is over: all of a mark lights up, however many pieces it is in. */
  over: ReadonlySet<string>
  /** The ids of those being pressed. */
  down: ReadonlySet<string>
  /** Whether a press on one does something. */
  pressable: boolean
}

const NONE: ReadonlySet<string> = new Set()

/** Provided by Annotated Text. */
export const MarkContext = React.createContext<MarkContextValue>({ current: NONE, over: NONE, down: NONE, pressable: false })
MarkContext.displayName = 'MarkContext'
