'use client'

import * as React from 'react'

/*
 * The words of the Types Table. The docs engine's types factories render
 * it, where an app can't pass it props, so it takes its words from a
 * provider above it, as Code Block does.
 */

/** Every word the Types Table shows of its own: its column heads and two labels. */
export interface TypesTableWords {
  /** Head of a component's props: "Prop". */
  prop: React.ReactNode
  /** Head of a component's data attributes: "Data attribute". */
  dataAttribute: React.ReactNode
  /** Head of a component's CSS variables: "CSS variable". */
  cssVariable: React.ReactNode
  /** Head of a function's options: "Property". */
  property: React.ReactNode
  /** Head of a function's parameters: "Parameter". */
  parameter: React.ReactNode
  /** Head of the type column: "Type". */
  type: React.ReactNode
  /** Head of the last column: "Description". */
  description: React.ReactNode
  /** Before a default value, under the type: "Default:". */
  defaultValue: React.ReactNode
  /** Over a function's return type: "Returns". */
  returns: React.ReactNode
}

const TypesTableWordsContext = React.createContext<TypesTableWords | null>(null)
TypesTableWordsContext.displayName = 'TypesTableWordsContext'

/** Props for TypesTableWordsProvider. */
export interface TypesTableWordsProviderProps {
  words: TypesTableWords
  children?: React.ReactNode
}

/** Gives every Types Table below it its words. Place it once, in the docs site's layout. */
export function TypesTableWordsProvider(props: TypesTableWordsProviderProps) {
  return (
    <TypesTableWordsContext.Provider value={props.words}>
      {props.children}
    </TypesTableWordsContext.Provider>
  )
}

/** Internal to the Types Table. Not exported from the index. */
export function useTypesTableWords(): TypesTableWords {
  const words = React.useContext(TypesTableWordsContext)
  if (words === null) {
    throw new Error(
      '@fairgarden/design: the Types Table takes its words from a TypesTableWordsProvider. Place one above it.',
    )
  }
  return words
}
