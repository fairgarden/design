import { TextDiff } from '@fairgarden/design/content/text-diff'
import { asAmended, inForce } from '../bylaws'

/** The same amendment, the two versions side by side from 768 px of container, one above the other below. */
export function TextDiffSplit() {
  return (
    <TextDiff
      kind="split"
      before={inForce}
      after={asAmended}
      beforeLabel="Bylaws in force"
      afterLabel="As amended"
      deletedLabel="Deleted:"
      insertedLabel="Inserted:"
    />
  )
}
