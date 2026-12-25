'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Link } from '@fairgarden/design/actions/link'
import { Comment, CommentThread } from '@fairgarden/design/content/comments'
import type from '@fairgarden/design/utils/type.module.css'
import type { Said } from './comments'
import styles from './review.module.css'

const when = ([words, date]: Said['day']) => <time dateTime={date}>{words}</time>

/** How much of the words is said again: all of them are marked in the text. */
const QUOTED = 120

/** The words something is said of, as they are quoted over it. */
export function Quoted({ words }: { words: string }) {
  const line = words.replace(/\n\n/g, ' ')
  return (
    <p className={`${type.typeCaption} ${styles.quoted}`}>
      On “{line.length > QUOTED ? `${line.slice(0, QUOTED).trimEnd()}…` : line}”
    </p>
  )
}

/** A comment by itself, for beside its paragraph, with the way to its answers. */
export function FirstWords({ comment, all, onOpen }: { comment: Said; all: readonly Said[]; onOpen: () => void }) {
  const answers = all.filter((one) => one.answers === comment.id).length
  return (
    <CommentThread>
      <Comment
        author={comment.author}
        time={when(comment.day)}
        actions={
          <Button variant="text" size="sm" onClick={onOpen} data-open={comment.id}>
            {answers === 0 ? `Reply to ${comment.author}` : answers === 1 ? '1 Reply' : `${answers} Replies`}
          </Button>
        }
      >
        <p>{comment.body}</p>
      </Comment>
    </CommentThread>
  )
}

export interface ThreadsProps {
  /** The comments to show, each with its answers. */
  threads: readonly Said[]
  /** Everything that was said, to find those in. */
  all: readonly Said[]
  /** What each has for its answer: a form. */
  answer?: (comment: Said) => React.ReactNode
  /** Whether these are the ones a link to a comment goes to, which are on the page once. */
  linked?: boolean
}

/** What was said of some words, and what was answered. */
export function Threads({ threads, all, answer, linked = false }: ThreadsProps) {
  return threads.map((comment) => (
    <div key={comment.id} className={styles.thread}>
      <Quoted words={comment.on!.words} />
      <CommentThread>
        <Comment
          id={linked ? comment.id : undefined}
          author={comment.author}
          time={when(comment.day)}
          replies={all
            .filter(({ answers }) => answers === comment.id)
            .map((reply) => (
              <Comment key={reply.id} id={linked ? reply.id : undefined} author={reply.author} time={when(reply.day)}>
                <p>{reply.body}</p>
              </Comment>
            ))}
          form={answer?.(comment)}
        >
          <p>{comment.body}</p>
        </Comment>
      </CommentThread>
      {linked ? (
        <p className={type.typeBodyUi}>
          <Link href={`#${comment.on!.source}-${comment.on!.first + 1}`}>See it in the text</Link>
        </p>
      ) : null}
    </div>
  ))
}
