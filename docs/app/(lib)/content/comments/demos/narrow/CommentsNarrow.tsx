'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Comment, CommentComposer, CommentThread } from '@fairgarden/design/content/comments'
import { Form } from '@fairgarden/design/forms/form'
import styles from './narrow.module.css'

/** A thread in a side panel: no avatars, so the words have all of its width. */
export function CommentsNarrow() {
  const [settled, setSettled] = React.useState(false)
  const [answering, setAnswering] = React.useState(false)
  const [added, setAdded] = React.useState<string[]>([])
  return (
    <div className={styles.panel}>
      <CommentThread aria-label="Comments on Section 4">
        <Comment
          author="Ana Díaz"
          time={<time dateTime="2027-03-09">March 9</time>}
          actions={
            <>
              <Button variant="text" size="sm" aria-expanded={answering} onClick={() => setAnswering(!answering)}>
                Reply
              </Button>
              <div>
                <Form
                  onSubmit={(event) => {
                    event.preventDefault()
                    setSettled(!settled)
                  }}
                >
                  <Button type="submit" variant="outline" size="sm">
                    {settled ? 'Open Again' : 'Settle'}
                  </Button>
                </Form>
              </div>
            </>
          }
          replies={[
            <Comment key="maya" author="Maya Ortiz" time={<time dateTime="2027-03-10">March 10</time>}>
              <p>Yes: by video or telephone, and they count toward the quorum.</p>
            </Comment>,
            ...added.map((text, index) => (
              <Comment key={index} author="You">
                <p>{text}</p>
              </Comment>
            )),
          ]}
          form={
            answering ? (
              // What is written stays under its name while the form is away.
              <CommentComposer
                label="Your reply"
                submitLabel="Post Reply"
                rows={2}
                keepAs="reply-to-ana"
                onSubmit={(text) => setAdded((texts) => [...texts, text])}
              />
            ) : null
          }
        >
          <p>Does Section 4 let a director vote from home?</p>
        </Comment>
      </CommentThread>
    </div>
  )
}
