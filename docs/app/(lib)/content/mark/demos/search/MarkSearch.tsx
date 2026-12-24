import { Mark } from '@fairgarden/design/content/mark'
import type from '@fairgarden/design/utils/type.module.css'

/** One hit of a results page: each word that was searched for is a mark of its own. */
export function MarkSearch() {
  return (
    <p className={type.typeBody}>
      The <Mark>compost</Mark> bins behind the shed take plant matter only. Turn the <Mark>compost</Mark> each
      Saturday, and leave the lid shut.
    </p>
  )
}
