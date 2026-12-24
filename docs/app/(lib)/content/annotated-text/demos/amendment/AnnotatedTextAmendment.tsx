'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { AnnotatedText, type TextRange } from '@fairgarden/design/content/annotated-text'
import { Comment, CommentComposer, CommentThread } from '@fairgarden/design/content/comments'
import type { TextMark } from '@fairgarden/design/content/mark'
import { diffText, rowText, TextDiff } from '@fairgarden/design/content/text-diff'
import { TextToolbar, TextToolbarButton } from '@fairgarden/design/navigation/text-toolbar'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './amendment.module.css'

const rows = diffText(
  'Dues are $20 a season, and are due on May 1.\n\nMembers water by hand in the early morning.',
  'Dues are $25 a season, and are due on May 1.\n\nMembers water by hand or by drip line, in the early morning.'
)

interface Said extends TextMark {
  words: string
  body: string
}

/** Select some words and comment on them; press marked ones to read what was said. */
export function AnnotatedTextAmendment() {
  const [said, setSaid] = React.useState<Said[]>([])
  const [writing, setWriting] = React.useState<TextRange | null>(null)
  const [reading, setReading] = React.useState<string[]>([])
  const box = React.useRef<HTMLDivElement>(null)

  const write = (range: TextRange | null) => {
    setReading([])
    setWriting(range)
  }
  // The box is there once it is drawn, and it is what somebody who asked for it wants.
  const about = writing && `${writing.first}:${writing.from}-${writing.last}:${writing.to}`
  React.useEffect(() => {
    if (about) box.current?.querySelector('textarea')?.focus({ preventScroll: true })
  }, [about])

  return (
    <div className={styles.stack}>
      <AnnotatedText
        held={writing}
        current={reading}
        onMarkPress={(ids) => {
          setWriting(null)
          setReading(ids)
        }}
      >
        <TextToolbar
          label="Selected words"
          hint="Select words to comment on them."
          status="You can comment on what you selected."
          noScript="To comment on a paragraph, use the button beside it."
        >
          <TextToolbarButton icon="add_comment" onAction={write}>
            Comment
          </TextToolbarButton>
        </TextToolbar>
        <TextDiff
          source="amendment"
          rows={rows}
          deletedLabel="Deleted:"
          insertedLabel="Inserted:"
          marks={said}
          markLabel="Commented:"
          className={styles.text}
          asides={rows.map((row, index) => (
            <Button
              key={index}
              variant="text"
              size="sm"
              iconOnly
              icon="add_comment"
              onClick={() => write({ source: 'amendment', first: index, last: index, from: 0, to: rowText(row).length, words: rowText(row, 'after') })}
            >
              Comment on paragraph {index + 1}
            </Button>
          ))}
        />
      </AnnotatedText>
      {writing ? (
        <div ref={box}>
          <p className={type.typeCaption}>On “{writing.words}”</p>
          <CommentComposer
            key={about}
            label="Your comment"
            submitLabel="Post Comment"
            onSubmit={(body) => {
              const { first, last, from, to, words } = writing
              const id = `comment-${said.length + 1}`
              setSaid((all) => [...all, { id, first, last, from, to, words, body }])
              setWriting(null)
              setReading([id])
            }}
          />
        </div>
      ) : (
        <CommentThread aria-label="Comments">
          {said
            .filter(({ id }) => reading.includes(id))
            .map(({ id, body, words }) => (
              <Comment key={id} author="You" time={`on “${words}”`}>
                <p>{body}</p>
              </Comment>
            ))}
        </CommentThread>
      )}
    </div>
  )
}
