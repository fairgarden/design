'use client'

import * as React from 'react'
import type { UseCodeResult } from '@fairgarden/docs/useCode'

import { FileTabs, FileTabsList, FileTabsPanel, type FileTab } from '../../navigation/file-tabs'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { say } from '../../utils/words'
import { useCodeBlockWords } from './CodeBlockWords'

/*
 * Internal to Code Block and Demo: the 56 px header, as fg-docs'
 * CodeBlockHeader, and the panel it labels. It is File Tabs, which owns the
 * header's geometry: one fixed row that never wraps, with the folder tabs
 * across the full width (or the one file's name, truncated where the
 * actions need its room), the frame's side edges drawn over them, the
 * tabs' native scroll row, the ⋮ always hanging outside the frame (with
 * one named file, the quiet inline icon Buttons sit beside the label; a
 * nameless file has no header row, only the hanging ⋮), and the status
 * laid over the tabs; its labels are mono (`mono`: file names). This
 * passes the actions as its `controls` and, as its `status`, the "-ing…"
 * busy label while useCode's `pendingTransform` is set [D84] (no
 * spinner). Copies confirm with a toast instead, never here. The loaded
 * and loading sections both render it, so their headers match. Not
 * exported from the index.
 */

export type CodeBlockHeaderProps = {
  /** The files as tabs (one: its label; none, a nameless file: no header row). */
  tabs: readonly FileTab[]
  /** The selected file's name. */
  value: string | undefined
  /** `useCode().selectFileName`; omitted while loading. */
  onValueChange?: (id: string) => void
  /** The loading state's tabs. */
  disabled?: boolean
  /** The Demo's code section: the header joins the preview with a rule. */
  embedded: boolean
  /** The actions (`CodeActionsMenu`, or the loading state's disabled stand-ins). */
  actions: React.ReactNode
  /** `useCode().pendingTransform`: `undefined` is idle; `null` is a swap back to the original (TS). */
  pending: UseCodeResult['pendingTransform']
  primary?: PrimaryScale
  secondary?: RadixScale
  /** The panel's content: the selected file's source. */
  children: React.ReactNode
}

/** The busy label's target: TS for the original, JS for the `js` transform, else its name. */
function pendingLabel(pending: string | null) {
  if (pending === null) return 'TS'
  return pending === 'js' ? 'JS' : pending
}

export function CodeBlockHeader(props: CodeBlockHeaderProps) {
  const {
    tabs,
    value,
    onValueChange,
    disabled,
    embedded,
    actions,
    pending,
    primary,
    secondary,
    children,
  } = props
  const words = useCodeBlockWords()
  const status = pending !== undefined ? say(words.switching, pendingLabel(pending)) : ''

  return (
    <FileTabs
      tabs={tabs}
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      frame={embedded ? 'joined' : 'top'}
      mono
      controls={actions}
      status={status}
      primary={primary}
      secondary={secondary}
    >
      <FileTabsList aria-label={words.files} />
      <FileTabsPanel>{children}</FileTabsPanel>
    </FileTabs>
  )
}
