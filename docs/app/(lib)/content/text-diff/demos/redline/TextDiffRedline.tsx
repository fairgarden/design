import { TextDiff } from '@fairgarden/design/content/text-diff'
import { asAmended, inForce } from '../bylaws'

/** A proposed amendment to Article IV, as a redline: deletions struck, insertions double-underlined. */
export function TextDiffRedline() {
  return <TextDiff before={inForce} after={asAmended} deletedLabel="Deleted:" insertedLabel="Inserted:" />
}
