import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Stat, StatBlock } from '@fairgarden/design/email/stat'
import { Text } from '@fairgarden/design/email/text'

export function StatHero() {
  return (
    <Email preview="Thank you for feeding your neighbors" lang="en">
      <Section gap={7}>
        <StatBlock kind="hero">
          <Stat
            label="Meals served"
            value="1,240"
            qualifier="by 86 volunteers this winter"
            delta="12% since 2025"
            deltaLabel="Up"
          />
        </StatBlock>
        <Text>
          Your gift helped serve{' '}
          <StatBlock kind="inline">
            <Stat value="1,240" unit="meals" qualifier="this December" />
          </StatBlock>
          , more than any month since the pantry opened.
        </Text>
      </Section>
    </Email>
  )
}
