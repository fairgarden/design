import { MarkedText, type TextMark } from '@fairgarden/design/content/mark'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './comments.module.css'

const rules = [
  'Members water by hand in the early morning, and keep hoses off the paths.',
  'Dues are $25 a season. They are due on May 1, and the Treasurer can agree on more time.',
  'Whoever leaves last closes the shed and locks the gate.',
]

/** The words from the first letter of one phrase to the last of another, as an app keeps them: by paragraph and character. */
const from = (id: string, first: number, start: string, last = first, end = start): TextMark => ({
  id,
  first,
  last,
  from: rules[first].indexOf(start),
  to: rules[last].indexOf(end) + end.length,
})

const comments = [
  from('early', 0, 'in the early morning'),
  from('dues', 1, '$25 a season. They are due on May 1'),
  // On some of the same words as the last, and on into the next rule.
  from('more-time', 1, 'due on May 1', 2, 'Whoever leaves last'),
]

/** Three comments on three rules: the server draws the marks, and two that overlap share the words between them. */
export function MarkComments() {
  return (
    <div className={`${type.typeBody} ${styles.rules}`}>
      {rules.map((rule, index) => (
        <p key={rule}>
          <MarkedText text={rule} marks={comments} markLabel="Commented:" paragraph={index} />
        </p>
      ))}
    </div>
  )
}
