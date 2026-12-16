'use client'

import * as React from 'react'
// Each provider's own path: the index would load Code Block itself on every page.
import {
  CodeBlockWordsProvider,
  type CodeBlockWords,
} from '@fairgarden/design/content/code-block/CodeBlockWords'
import {
  TypesTableWordsProvider,
  type TypesTableWords,
} from '@fairgarden/design/content/types-table/TypesTableWords'
import { ToastProvider } from '@fairgarden/design/feedback/toast'

/*
 * The words of the parts every docs page shares, which take them from a
 * provider: the toasts, and the code blocks, demos and types tables the docs
 * engine renders. A client module, since some are functions of a file's
 * name or a count. A site in several languages passes its messages here.
 */

const codeBlockWords: CodeBlockWords = {
  files: 'Files',
  variant: 'Variant',
  phone: 'Phone Width',
  transform: 'Transpile to JavaScript',
  switching: (target) => `Switching to ${target}…`,
  more: 'More actions',
  copy: (file) => (file ? `Copy ${file} source` : 'Copy code'),
  copyLink: (file) => (file ? `Copy ${file} link` : 'Copy link'),
  viewSource: (file) => (file ? `View ${file} source` : 'View source'),
  copyMarkdown: 'Copy all files as Markdown',
  reset: 'Reset edits',
  showAll: (lines) => (lines == null ? 'Show all lines' : `Show all ${lines} lines`),
  showFewer: 'Show fewer lines',
  copied: ({ kind, file }) => {
    if (kind === 'link') return 'Link copied'
    if (kind === 'markdown') return 'Markdown copied'
    return `${file ?? 'Code'} copied`
  },
  copyFailed: ({ kind, file }) => {
    if (kind === 'link') return 'Couldn’t copy the link'
    if (kind === 'markdown') return 'Couldn’t copy the Markdown'
    return `Couldn’t copy ${file ?? 'the code'}`
  },
  copyFailedReason: 'The browser didn’t allow access to the clipboard.',
}

const typesTableWords: TypesTableWords = {
  prop: 'Prop',
  dataAttribute: 'Data attribute',
  cssVariable: 'CSS variable',
  property: 'Property',
  parameter: 'Parameter',
  type: 'Type',
  description: 'Description',
  defaultValue: 'Default:',
  returns: 'Returns',
}

/** The toasts, and the words for the docs engine's parts. */
export function DocsWords({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider
      label="Notifications"
      closeLabel="Close"
      statusLabels={{
        info: 'Information',
        success: 'Success',
        warning: 'Warning',
        danger: 'Error',
      }}
      queueText={(position, total) => `${position} of ${total}`}
    >
      <CodeBlockWordsProvider words={codeBlockWords}>
        <TypesTableWordsProvider words={typesTableWords}>{children}</TypesTableWordsProvider>
      </CodeBlockWordsProvider>
    </ToastProvider>
  )
}
