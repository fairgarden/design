'use client'

import { TextDiff } from '@fairgarden/design/content/text-diff'
import { article } from '../bylaws'

/** A nine-section article with one section amended: the unchanged ones fold, a section of context kept on each side. */
export function TextDiffFolds() {
  return (
    <TextDiff
      before={article.before}
      after={article.after}
      context={1}
      unchangedLabel={(count) => `Show ${count} unchanged sections`}
      unchangedOpenLabel={(count) => `Hide ${count} unchanged sections`}
      deletedLabel="Deleted:"
      insertedLabel="Inserted:"
    />
  )
}
