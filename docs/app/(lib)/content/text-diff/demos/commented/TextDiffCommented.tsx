import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { diffText, rowText, TextDiff } from '@fairgarden/design/content/text-diff'
import type { TextMark } from '@fairgarden/design/content/mark'
import { article } from '../bylaws'

// Compared once, where the page is made. An app's own numbers are the rows' from here on.
const rows = diffText(article.before, article.after)

const on = (id: string, row: number, words: string): TextMark => {
  const from = rowText(rows[row]).indexOf(words)
  return { id, first: row, last: row, from, to: from + words.length, details: `comment-${id}` }
}

/** What each comment is on, as an app has it stored. */
const comments = [on('dues', 3, 'as the Board sets them'), on('water', 5, 'or by drip line, in the early morning')]

/** An amendment people have commented on: their words marked, and beside each paragraph the way to say more. */
export function TextDiffCommented() {
  return (
    <TextDiff
      rows={rows}
      deletedLabel="Deleted:"
      insertedLabel="Inserted:"
      context={1}
      unchangedLabel="Show the unchanged sections"
      unchangedOpenLabel="Hide the unchanged sections"
      marks={comments}
      markLabel="Commented:"
      rowIdPrefix="section"
      asides={rows.map((row, index) => {
        const here = comments.filter(({ first, last }) => first <= index && index <= last)
        const section = rowText(row, 'after').split('.', 1)[0]
        return (
          <React.Fragment key={index}>
            <Button variant="text" size="sm" iconOnly icon="add_comment" render={<a href={`#comment-on-${index + 1}`} />} nativeButton={false}>
              Comment on {section}
            </Button>
            {here.length > 0 ? (
              <Button variant="text" size="sm" icon="comment" render={<a href={`#comment-${here[0].id}`} />} nativeButton={false} aria-label={`${here.length} comment on ${section}`}>
                {here.length}
              </Button>
            ) : null}
          </React.Fragment>
        )
      })}
    />
  )
}
