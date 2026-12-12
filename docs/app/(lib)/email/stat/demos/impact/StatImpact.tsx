import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Stat, StatBlock } from '@fairgarden/design/email/stat'
import { Text } from '@fairgarden/design/email/text'

export function StatImpact() {
  return (
    <Email preview="What your gifts did this winter" lang="en">
      <Section gap={5}>
        <Text type="h2">Your Winter in Numbers</Text>
        <StatBlock>
          <Stat label="Meals served" value="1,240" qualifier="at three pantries" source="Pantry log, December 2026" />
          <Stat
            label="Volunteers"
            value="86"
            unit="people"
            delta="12% since 2025"
            deltaDirection="up"
            deltaLabel="Up"
          />
        </StatBlock>
        <StatBlock>
          <Stat label="Coats given" value="312" />
          <Stat
            label="Families waiting"
            value="14"
            delta="9 fewer than last year"
            deltaDirection="down"
            deltaLabel="Down"
          />
          <Stat label="Pantries open" value="3" qualifier="six days a week" />
          <Stat label="Rides to clinics" value="58" />
        </StatBlock>
      </Section>
      <Ground preset="tide">
        <Section>
          <StatBlock>
            <Stat label="Raised this season" value="$48,500" qualifier="of a $60,000 goal" source="As of December 9, 2026" />
          </StatBlock>
        </Section>
      </Ground>
    </Email>
  )
}
