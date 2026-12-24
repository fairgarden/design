import { Link } from '@fairgarden/design/actions/link'
import { CommentComposer } from '@fairgarden/design/content/comments'
import { TextDiff } from '@fairgarden/design/content/text-diff'
import type from '@fairgarden/design/utils/type.module.css'
import { articleBy, sectionOf } from './amendment'
import { MOST, paragraphRange } from './comments'
import { postAndReturn } from './postComment'
import { ReviewFrame } from './ReviewFrame'
import styles from './review.module.css'

/** One paragraph with an ordinary form under it: what the button beside it goes to where there is no JavaScript. */
export function CommentPage({ source, paragraph, at }: { source: string; paragraph: number; at: string }) {
  const { title, rows } = articleBy(source)!
  const range = paragraphRange(source, paragraph)!
  return (
    <ReviewFrame document={false}>
      <div className={styles.page}>
        <header className={styles.header}>
          <h1 className={type.typeH2}>Comment on {sectionOf(rows[paragraph])}</h1>
          <p className={type.typeBody}>
            {title}. <Link href={`${at}#${source}-${paragraph + 1}`}>Back to the amendment</Link>
          </p>
        </header>
        <TextDiff rows={rows.slice(paragraph, paragraph + 1)} deletedLabel="Deleted:" insertedLabel="Inserted:" />
        <CommentComposer label="Your comment" submitLabel="Post Comment" busyLabel="Posting…" maxLength={MOST} action={postAndReturn.bind(null, at)}>
          {(['source', 'first', 'last', 'from', 'to'] as const).map((name) => (
            <input key={name} type="hidden" name={name} value={range[name]} />
          ))}
        </CommentComposer>
      </div>
    </ReviewFrame>
  )
}
