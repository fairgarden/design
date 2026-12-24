'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Comment, CommentComposer, CommentThread } from '@fairgarden/design/content/comments'
import { Avatar, AvatarFallback } from '@fairgarden/design/feedback/avatar'
import styles from './discussion.module.css'

/** Members discussing an amendment before its vote. */
export function CommentsDiscussion() {
  const [added, setAdded] = React.useState<string[]>([])
  return (
    <div className={styles.stack}>
      <CommentThread aria-label="Comments">
        <Comment
          avatar={<Avatar size="sm"><AvatarFallback>AD</AvatarFallback></Avatar>}
          author="Ana Díaz"
          time={<time dateTime="2027-03-09">March 9</time>}
          actions={<Button variant="text" size="sm">Reply</Button>}
          replies={
            <Comment
              avatar={<Avatar size="sm"><AvatarFallback>MO</AvatarFallback></Avatar>}
              author="Maya Ortiz"
              time={<time dateTime="2027-03-10">March 10</time>}
              replies={
                <Comment avatar={<Avatar size="sm"><AvatarFallback>AD</AvatarFallback></Avatar>} author="Ana Díaz" time={<time dateTime="2027-03-11">March 11</time>}>
                  <p>Then I have no objection.</p>
                </Comment>
              }
            >
              <p>Yes: by video or telephone, and they count toward the quorum.</p>
            </Comment>
          }
        >
          <p>Does Section 4 let a director vote from home?</p>
        </Comment>
        {added.map((text, index) => (
          <Comment key={index} avatar={<Avatar size="sm"><AvatarFallback>YO</AvatarFallback></Avatar>} author="You">
            <p>{text}</p>
          </Comment>
        ))}
      </CommentThread>
      <CommentComposer label="Add a comment" submitLabel="Post Comment" busyLabel="Posting…" onSubmit={(text) => setAdded((was) => [...was, text])} />
    </div>
  )
}
