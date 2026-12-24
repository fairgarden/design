'use client'

import * as React from 'react'
import { Comment, CommentComposer, CommentThread } from '@fairgarden/design/content/comments'
import { postComment } from './postComment'
import styles from './plain-form.module.css'

/** A composer that is an ordinary form: it posts before the page's JavaScript is there, and without it. */
export function CommentsPlainForm() {
  const [posted, post] = React.useActionState(postComment, { comments: [], words: '' })
  return (
    <div className={styles.stack}>
      <CommentThread aria-label="Comments">
        <Comment author="Maya Ortiz" time={<time dateTime="2027-03-10">March 10</time>}>
          <p>The shed key is with me until Sunday.</p>
        </Comment>
        {posted.comments.map((words, index) => (
          <Comment key={index} author="You">
            <p>{words}</p>
          </Comment>
        ))}
      </CommentThread>
      <CommentComposer
        label="Add a comment"
        submitLabel="Post Comment"
        busyLabel="Posting…"
        action={post}
        maxLength={400}
        defaultValue={posted.words}
        error={posted.error}
      />
    </div>
  )
}
