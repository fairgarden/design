import * as React from 'react'
import { Motion, MotionFact, MotionFacts, MotionTally, MotionTallyRow } from '@fairgarden/design/content/motion'
import {
  Motion as EmailMotion,
  MotionFact as EmailMotionFact,
  MotionFacts as EmailMotionFacts,
  MotionTally as EmailMotionTally,
  MotionTallyRow as EmailMotionTallyRow,
} from '@fairgarden/design/email/motion'
import type { Check, ParityCases, Target } from '../parity'
import type { StyleChecks } from '../expectStyles'

export const cases: ParityCases = {}
export const styles: StyleChecks = {}

const text = (value: string, checks: Check[]) => ({ web: { text: value } as Target, email: { text: value } as Target, checks })
const title = 'To adopt the 2027 budget'

// The tally's track and bar: an outlined track, a fill to the ratio.
const tallyParts: StyleChecks[string] = [
  { web: '[aria-hidden="true"]:has(> span[style])', email: 'table[style*="table-layout:fixed"]', properties: ['border-top-color', 'border-top-width', 'height'] },
  { web: 'span[style*="--tally-ratio"]', email: 'td[style*="background-color"]', properties: ['background-color'] },
]

for (const { id, ground, field } of [{ id: 'paper' }, { id: 'night', ground: 'night' as const }, { id: 'forest', field: 'forest' as const }]) {
  cases[id] = {
    ground,
    field,
    web: () => (
      <Motion title={title} number="Motion 4" status="adopted" statusLabel="Adopted">
        <MotionFacts>
          <MotionFact label="Moved by">Ana Reyes</MotionFact>
          <MotionFact label="Seconded by">Sam Okafor</MotionFact>
        </MotionFacts>
        <MotionTally threshold="Two-thirds of votes cast">
          <MotionTallyRow label="For" count={42} />
          <MotionTallyRow label="Against" count={9} />
          <MotionTallyRow label="Abstain" count={3} />
        </MotionTally>
      </Motion>
    ),
    email: () => (
      <EmailMotion title={title} number="Motion 4" status="adopted" statusLabel="Adopted">
        <EmailMotionFacts>
          <EmailMotionFact label="Moved by">Ana Reyes</EmailMotionFact>
          <EmailMotionFact label="Seconded by">Sam Okafor</EmailMotionFact>
        </EmailMotionFacts>
        <EmailMotionTally threshold="Two-thirds of votes cast">
          <EmailMotionTallyRow label="For" count={42} />
          <EmailMotionTallyRow label="Against" count={9} />
          <EmailMotionTallyRow label="Abstain" count={3} />
        </EmailMotionTally>
      </EmailMotion>
    ),
    targets: [
      text('Motion 4', ['paint', 'type', 'box']),
      { web: { role: 'heading', name: title }, email: { role: 'heading', name: title }, checks: ['paint', 'type', 'box'] },
      text('Adopted', ['paint', 'type']),
      text('Moved by', ['paint', 'type', 'box']),
      text('Ana Reyes', ['paint', 'type', 'box']),
      text('Against', ['paint', 'type']),
      text('42', ['paint', 'type']),
      text('Two-thirds of votes cast', ['paint', 'type', 'box']),
    ],
  }
  styles[id] = tallyParts
}
