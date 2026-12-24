'use client'

import * as React from 'react'
import { AnnotatedText, textParagraph, textSource, type TextRange } from '@fairgarden/design/content/annotated-text'
import { TextToolbar, TextToolbarButton } from '@fairgarden/design/navigation/text-toolbar'
import type from '@fairgarden/design/utils/type.module.css'
import { rules } from '../rules'
import styles from '../text-toolbar.module.css'

/** More of the rules than one comment is about. */
const isTooMuch = (range: TextRange | null) => range !== null && range.last > range.first + 1

/** Select some words: the button is on, on a phone in a bar at the foot of the window. */
export function TextToolbarComment() {
  const [about, setAbout] = React.useState<string>()
  return (
    <AnnotatedText>
      <TextToolbar
        label="Selected words"
        hint="Select words to comment on them."
        status={(range) => (isTooMuch(range) ? 'That is too much. Select two rules or fewer.' : 'You can comment on what you selected.')}
        noScript="To comment on a rule, use the button beside it."
      >
        <TextToolbarButton icon="add_comment" disabled={isTooMuch} onAction={(range) => setAbout(range?.words)}>
          Comment
        </TextToolbarButton>
      </TextToolbar>
      <div {...textSource('rules')} className={`${type.typeBody} ${styles.rules}`}>
        {rules.map((rule, index) => (
          <p key={rule} {...textParagraph(index)}>
            {rule}
          </p>
        ))}
      </div>
      <p role="status" className={type.typeCaption}>
        {about ? `A comment on “${about}”` : null}
      </p>
    </AnnotatedText>
  )
}
