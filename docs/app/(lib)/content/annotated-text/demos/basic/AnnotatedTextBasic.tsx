'use client'

import { useState } from 'react'
import {
  AnnotatedText,
  textParagraph,
  textSource,
} from '@fairgarden/design/content/annotated-text'
import {
  TextToolbar,
  TextToolbarButton,
} from '@fairgarden/design/navigation/text-toolbar'
import styles from './basic.module.css'

export function AnnotatedTextBasic() {
  const [quote, setQuote] = useState<string>()

  return (
    <AnnotatedText>
      <TextToolbar
        label="Selected words"
        hint="Select words to quote them."
        status={() => 'You can quote what you selected.'}
      >
        <TextToolbarButton onAction={(range) => setQuote(range?.words)}>
          Quote Words
        </TextToolbarButton>
      </TextToolbar>
      <div {...textSource('rules')} className={styles.text}>
        <p {...textParagraph(0)}>Water by hand in the early morning.</p>
        <p {...textParagraph(1)}>Whoever leaves last locks the gate.</p>
      </div>
      {quote ? <blockquote>{quote}</blockquote> : null}
    </AnnotatedText>
  )
}
