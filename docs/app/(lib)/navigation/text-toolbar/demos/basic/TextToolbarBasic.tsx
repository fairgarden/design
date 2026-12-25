'use client'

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

export function TextToolbarBasic() {
  return (
    <AnnotatedText>
      <TextToolbar
        label="Selected words"
        hint="Select words to copy them."
        status={() => 'You can copy what you selected.'}
      >
        <TextToolbarButton
          onAction={(range) => {
            if (range) navigator.clipboard.writeText(range.words)
          }}
        >
          Copy Words
        </TextToolbarButton>
      </TextToolbar>
      <div {...textSource('rules')} className={styles.text}>
        <p {...textParagraph(0)}>Water by hand in the early morning.</p>
      </div>
    </AnnotatedText>
  )
}
