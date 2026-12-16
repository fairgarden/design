import * as React from 'react'
import { Button } from '@fairgarden/design/email/button'
import { Email } from '@fairgarden/design/email/email'
import { Motion, MotionFact, MotionFacts, MotionTally, MotionTallyRow } from '@fairgarden/design/email/motion'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

/** The results of the annual meeting: each motion's outcome and tally, then the minutes. */
export function MotionResults() {
  return (
    <Email preview="The 2027 budget passed, 42 to 9" lang="en">
      <Section gap={5}>
        <Text type="h2">Annual meeting results</Text>
        <Text>Fifty-four members voted in person and online on March 14.</Text>
        <Motion title="To adopt the 2027 budget" number="Motion 4" status="adopted" statusLabel="Adopted">
          <MotionFacts>
            <MotionFact label="Moved by">Ana Reyes</MotionFact>
            <MotionFact label="Seconded by">Sam Okafor</MotionFact>
          </MotionFacts>
          <MotionTally threshold="Passing took a majority of votes cast.">
            <MotionTallyRow label="For" count={42} />
            <MotionTallyRow label="Against" count={9} />
            <MotionTallyRow label="Abstain" count={3} />
          </MotionTally>
        </Motion>
        <Motion title="To extend gate hours to 10 pm" number="Motion 5" status="failed" statusLabel="Failed">
          <MotionTally threshold="Passing took two-thirds of votes cast.">
            <MotionTallyRow label="For" count={30} />
            <MotionTallyRow label="Against" count={24} />
          </MotionTally>
        </Motion>
        <Button href="https://example.org/meetings/2027-03-14" variant="outline">
          Read the minutes
        </Button>
      </Section>
    </Email>
  )
}
