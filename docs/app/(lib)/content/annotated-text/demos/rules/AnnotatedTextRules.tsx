'use client'

import * as React from 'react'
import {
  AnnotatedText,
  textParagraph,
  textSource,
  type TextRange,
} from '@fairgarden/design/content/annotated-text'
import { MarkedText } from '@fairgarden/design/content/mark'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './rules.module.css'

const rules = [
  'Members water by hand in the early morning, and keep hoses off the paths.',
  'Dues are $25 a season. They are due on May 1, and the Treasurer can agree on more time.',
  'Whoever leaves last closes the shed and locks the gate.',
]

const marks = [{ id: 'early', first: 0, last: 0, from: 22, to: 42 }]

/** What the region tells an app: the words somebody selects, and the mark they press. */
export function AnnotatedTextRules() {
  const [range, setRange] = React.useState<TextRange | null>(null)
  const [reading, setReading] = React.useState<string[]>([])
  return (
    <div className={styles.stack}>
      <AnnotatedText onRangeChange={setRange} current={reading} onMarkPress={setReading}>
        <div {...textSource('rules')} className={`${type.typeBody} ${styles.rules}`}>
          {rules.map((rule, index) => (
            <p key={rule} {...textParagraph(index)}>
              <MarkedText text={rule} marks={marks} markLabel="Commented:" paragraph={index} />
            </p>
          ))}
        </div>
      </AnnotatedText>
      <p role="status" className={type.typeData}>
        {range
          ? `${range.source}, ${range.first + 1}:${range.from} to ${range.last + 1}:${range.to}, “${range.words}”`
          : reading.length > 0
            ? `Reading ${reading.join(', ')}`
            : 'Nothing selected'}
      </p>
    </div>
  )
}
