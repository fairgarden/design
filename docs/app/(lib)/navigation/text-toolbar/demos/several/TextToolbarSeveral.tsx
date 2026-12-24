'use client'

import * as React from 'react'
import { Toggle } from '@fairgarden/design/actions/toggle'
import { AnnotatedText, textParagraph, textSource, useTextRange } from '@fairgarden/design/content/annotated-text'
import { TextToolbar, TextToolbarButton } from '@fairgarden/design/navigation/text-toolbar'
import { ToolbarGroup, ToolbarItem, ToolbarSeparator } from '@fairgarden/design/navigation/toolbar'
import type from '@fairgarden/design/utils/type.module.css'
import { rules } from '../rules'
import styles from '../text-toolbar.module.css'

/** A control of an app's own: it asks for the words itself, and shows a state the selection has. */
function KeepToggle({ kept, onKeep }: { kept: readonly string[]; onKeep: (words: string, on: boolean) => void }) {
  const range = useTextRange()
  const words = range?.words ?? ''
  return (
    <ToolbarItem
      disabled={range === null}
      focusableWhenDisabled
      render={
        <Toggle size="sm" pressed={kept.includes(words)} onPressedChange={(on) => onKeep(words, on)}>
          Keep
        </Toggle>
      }
    />
  )
}

/** Several tools on the same words, in groups: each has them, and they stay selected from one to the next. */
export function TextToolbarSeveral() {
  const [kept, setKept] = React.useState<string[]>([])
  const [did, setDid] = React.useState<string>()
  return (
    <AnnotatedText>
      <TextToolbar label="Selected words" hint="Select words to keep, copy or comment on." status="Use the tools on what you selected.">
        <TextToolbarButton icon="add_comment" onAction={(range) => setDid(`A comment on “${range?.words}”`)}>
          Comment
        </TextToolbarButton>
        <ToolbarSeparator />
        <ToolbarGroup>
          <KeepToggle kept={kept} onKeep={(words, on) => setKept((all) => (on ? [...all, words] : all.filter((one) => one !== words)))} />
          <TextToolbarButton iconOnly icon="content_copy" onAction={(range) => setDid(`Copied “${range?.words}”`)}>
            Copy
          </TextToolbarButton>
        </ToolbarGroup>
      </TextToolbar>
      <div {...textSource('rules')} className={`${type.typeBody} ${styles.rules}`}>
        {rules.map((rule, index) => (
          <p key={rule} {...textParagraph(index)}>
            {rule}
          </p>
        ))}
      </div>
      <p role="status" className={type.typeCaption}>
        {did}
      </p>
      {kept.length > 0 ? <p className={type.typeCaption}>Kept: {kept.map((words) => `“${words}”`).join(', ')}</p> : null}
    </AnnotatedText>
  )
}
