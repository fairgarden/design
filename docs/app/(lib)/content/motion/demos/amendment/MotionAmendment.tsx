'use client'

import * as React from 'react'
import { Ballot, Motion, MotionFact, MotionFacts, MotionTally, MotionTallyRow } from '@fairgarden/design/content/motion'
import { TextDiff } from '@fairgarden/design/content/text-diff'
import styles from './amendment.module.css'

/** Two motions, each under its number: an amendment as adopted, and the next motion with a member's ballot in it. */
export function MotionAmendment() {
  const [vote, setVote] = React.useState<string | null>(null)
  return (
    <div className={styles.stack}>
      <Motion
        number="Motion 2027-04"
        title="That Article IV, Section 1 be amended as follows."
        status="adopted"
        statusLabel="Adopted"
      >
        <MotionFacts>
          <MotionFact label="Moved by">Maya Ortiz</MotionFact>
          <MotionFact label="Seconded by">Sam Lee</MotionFact>
        </MotionFacts>
        <MotionTally threshold="Two-thirds of votes cast">
          <MotionTallyRow label="Yes" count={42} />
          <MotionTallyRow label="No" count={9} />
          <MotionTallyRow label="Abstain" count={3} />
        </MotionTally>
        <TextDiff
          before="The Board of Directors shall meet monthly."
          after="The Board of Directors shall meet at least quarterly."
          deletedLabel="Deleted:"
          insertedLabel="Inserted:"
        />
      </Motion>
      <Motion
        number="Motion 2027-05"
        title="That the garden add a second compost site."
        status="pending"
        statusLabel="Open"
      >
        <MotionFacts>
          <MotionFact label="Moved by">Sam Lee</MotionFact>
          <MotionFact label="Voting closes">May 2</MotionFact>
        </MotionFacts>
        <Ballot
          question="Your vote"
          choices={[
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
            { value: 'abstain', label: 'Abstain' },
          ]}
          vote={vote}
          onVote={setVote}
          votedLabel={(choice) => <>You voted: {choice}</>}
          submitLabel="Cast Vote"
          note="Secret ballot: your name isn’t kept with your vote."
        />
      </Motion>
    </div>
  )
}
