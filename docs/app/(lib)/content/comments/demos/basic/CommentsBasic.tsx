'use client'

import { useState } from 'react'
import {
  Comment,
  CommentComposer,
  CommentThread,
} from '@fairgarden/design/content/comments'

export function CommentsBasic() {
  const [comments, setComments] = useState([
    'The shed key is with me until Sunday.',
  ])

  return (
    <>
      <CommentThread aria-label="Comments">
        {comments.map((words) => (
          <Comment key={words} author="Maya Ortiz">
            <p>{words}</p>
          </Comment>
        ))}
      </CommentThread>
      <CommentComposer
        label="Add a comment"
        submitLabel="Post Comment"
        onSubmit={(words) => setComments([...comments, words])}
      />
    </>
  )
}
