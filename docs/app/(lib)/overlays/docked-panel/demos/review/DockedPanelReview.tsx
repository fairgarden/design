'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import {
  AnnotatedText,
  bringMarginNote,
  MarginNote,
  MarginNotes,
  MarginNotesToggle,
  type TextRange,
} from '@fairgarden/design/content/annotated-text'
import { CommentComposer } from '@fairgarden/design/content/comments'
import { TextDiff } from '@fairgarden/design/content/text-diff'
import { TextToolbar, TextToolbarButton } from '@fairgarden/design/navigation/text-toolbar'
import { DockedPanel } from '@fairgarden/design/overlays/docked-panel'
import type from '@fairgarden/design/utils/type.module.css'
import { articles, sectionOf } from './amendment'
import { firstSaid, MOST, paragraphRange, type Said } from './comments'
import { postAndReturn, postComment } from './postComment'
import { ReviewFrame } from './ReviewFrame'
import { FirstWords, Quoted, Threads } from './Threads'
import styles from './review.module.css'

/** What the panel is about: words somebody is writing about, or what was said of some. */
type Showing = { writing: TextRange } | { reading: readonly string[] } | null

/** A range in a word, to tell it from another. */
const nameOf = ({ source, first, last, from, to }: TextRange) => `${source}-${first}-${from}-${last}-${to}`

export interface DockedPanelReviewProps {
  /** What you said before, where the page knows. */
  mine?: Said[]
  /** Where each paragraph has a page of its own to comment on it: for a browser without JavaScript, and for a tab of its own. */
  at?: string
}

/** An amendment under review: select words, or press the button beside a paragraph, and say something of them. */
export function DockedPanelReview({ mine = [], at = '/preview/overlays/docked-panel/demos/review' }: DockedPanelReviewProps) {
  const [added, setAdded] = React.useState(mine)
  const [showing, setShowing] = React.useState<Showing>(null)
  /** Whether every comment stands beside its paragraph, where the window has room for that. */
  const [everything, setEverything] = React.useState(false)
  const all = [...firstSaid, ...added]
  const comments = all.filter(({ on }) => on !== undefined)
  const writing = showing && 'writing' in showing ? showing.writing : null
  const reading = showing && 'reading' in showing ? showing.reading : []
  const threads = comments.filter(({ id }) => reading.includes(id))
  /** The words it is about, for the way back to them. */
  const about = writing ?? threads[0]?.on

  /** What was said of some words: the note beside them, where there is one, or the panel. */
  const read = (ids: readonly string[]) => {
    if (!bringMarginNote(ids)) setShowing({ reading: ids })
  }

  const post = async (form: FormData, body: string) => {
    form.set('body', body)
    const now = await postComment(form)
    setAdded(now)
    return now.at(-1)
  }

  return (
    <ReviewFrame document>
      <article className={styles.page}>
        <header className={styles.header}>
          <h1 className={type.typeH2}>Spring amendment</h1>
          <p className={type.typeBody}>Before the members on April 3. Say what you think of any of it.</p>
        </header>

        <AnnotatedText held={writing} current={reading} onMarkPress={(ids) => setShowing({ reading: ids })}>
          <TextToolbar
            label="Selected words"
            hint="Select words to comment on them."
            status="You can comment on what you selected."
            noScript="To comment on a paragraph, use the button beside it."
            end={
              <MarginNotesToggle pressed={everything} onPressedChange={setEverything}>
                All Comments
              </MarginNotesToggle>
            }
          >
            <TextToolbarButton icon="add_comment" onAction={(range) => range && setShowing({ writing: range })}>
              Comment
            </TextToolbarButton>
          </TextToolbar>

          {articles.map(({ id, title, rows }) => (
            <section key={id} className={styles.article}>
              <h2 id={id} className={type.typeItemhead}>
                {title}
              </h2>
              <TextDiff
                source={id}
                rows={rows}
                deletedLabel="Deleted:"
                insertedLabel="Inserted:"
                marks={comments.filter(({ on }) => on!.source === id).map((comment) => ({ ...comment.on!, id: comment.id, details: comment.id }))}
                markLabel="Commented:"
                rowIdPrefix={id}
                asides={rows.map((row, index) => {
                  const here = comments.filter(({ on }) => on!.source === id && on!.first <= index && index <= on!.last)
                  return (
                    <React.Fragment key={index}>
                      <Button
                        variant="text"
                        size="sm"
                        iconOnly
                        icon="add_comment"
                        render={<a href={`${at}/comment/${id}/${index + 1}`} data-add="" />}
                        nativeButton={false}
                        onClick={onPlainPress(() => setShowing({ writing: paragraphRange(id, index)! }))}
                      >
                        Comment on {sectionOf(row)}
                      </Button>
                      {here.length > 0 ? (
                        <Button
                          variant="text"
                          size="sm"
                          icon="comment"
                          aria-label={`${here.length === 1 ? 'One comment' : `${here.length} comments`} on ${sectionOf(row)}`}
                          render={<a href={`#${here[0].id}`} />}
                          nativeButton={false}
                          onClick={onPlainPress(() => read(here.map((comment) => comment.id)))}
                        >
                          {here.length}
                        </Button>
                      ) : null}
                    </React.Fragment>
                  )
                })}
                notes={
                  everything
                    ? rows.map((row, index) => {
                        const begun = comments.filter(({ on }) => on!.source === id && on!.first === index)
                        if (begun.length === 0) return null
                        return (
                          <MarginNotes key={index} label={`Comments on ${sectionOf(row)}`}>
                            {begun.map((comment) => (
                              <MarginNote key={comment.id} about={comment.id}>
                                <FirstWords comment={comment} all={all} onOpen={() => setShowing({ reading: [comment.id] })} />
                              </MarginNote>
                            ))}
                          </MarginNotes>
                        )
                      })
                    : undefined
                }
              />
            </section>
          ))}
        </AnnotatedText>

        <section className={styles.article}>
          <h2 id="said" className={type.typeItemhead}>
            What people said
          </h2>
          <Threads threads={comments} all={all} linked answer={(comment) => <Reply to={comment} action={postAndReturn.bind(null, at)} post={post} />} />
        </section>
      </article>

      <DockedPanel
        open={writing !== null || threads.length > 0}
        onOpenChange={() => setShowing(null)}
        title={writing ? 'New comment' : threads.length > 1 ? `${threads.length} comments` : 'Comment'}
        closeLabel="Close"
        about={writing ? nameOf(writing) : reading.join(' ')}
        initialFocus={writing ? 'field' : 'panel'}
        finalFocus={() => {
          if (!about) return null
          // The note beside the words, where every comment shows; or the control there.
          const note = document.querySelector<HTMLElement>(`[data-open="${threads[0]?.id}"]`)
          return note?.checkVisibility() ? note : document.querySelector<HTMLElement>(`#${about.source}-${about.first + 1} [data-add]`)
        }}
      >
        {writing ? (
          <div className={styles.thread}>
            <Quoted words={writing.words} />
            <CommentComposer
              label="Your comment"
              submitLabel="Post Comment"
              busyLabel="Posting…"
              maxLength={MOST}
              keepAs={`review ${nameOf(writing)}`}
              onSubmit={async (body) => {
                const form = new FormData()
                for (const [name, value] of Object.entries(writing)) form.set(name, String(value))
                const said = await post(form, body)
                // Unless they have closed it since, or gone on to something else.
                if (said) setShowing((now) => (now !== null && 'writing' in now && now.writing === writing ? { reading: [said.id] } : now))
              }}
            />
          </div>
        ) : (
          <div className={styles.threads}>
            <Threads
              threads={threads}
              all={all}
              answer={(comment) => <Reply key={comment.id} to={comment} keepAs={`review ${comment.id}`} post={post} />}
            />
          </div>
        )}
      </DockedPanel>
    </ReviewFrame>
  )
}

interface ReplyProps {
  /** The comment it answers. */
  to: Said
  post: (form: FormData, body: string) => Promise<unknown>
  keepAs?: string
  /** Where the form goes without JavaScript. */
  action?: (form: FormData) => Promise<void>
}

/** An answer to a comment: in the panel, and under what people said, where it is an ordinary form too. */
function Reply({ to, post, keepAs, action }: ReplyProps) {
  return (
    <CommentComposer
      label="Your reply"
      submitLabel="Post Reply"
      busyLabel="Posting…"
      rows={2}
      maxLength={MOST}
      keepAs={keepAs}
      action={action}
      onSubmit={async (body) => {
        const form = new FormData()
        form.set('answers', to.id)
        await post(form, body)
      }}
    >
      <input type="hidden" name="answers" value={to.id} />
    </CommentComposer>
  )
}

/** A press on a link that the page answers itself. In a tab of its own it is the page the link goes to. */
const onPlainPress = (act: () => void) => (event: React.MouseEvent) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  act()
}
