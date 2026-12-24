import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

export function SectionDensity() {
  return (
    <Email preview="Sections" lang="en">
      <Section align="center">
        <Text type="display">Default</Text>
        <Text>56 px above and below, centered.</Text>
      </Section>
      <Ground preset="white">
        <Section density="compact" gap={2}>
          <Text type="kicker">Compact</Text>
          <Text>32 px above and below, an 8 px gap.</Text>
        </Section>
      </Ground>
      <Section density="spacious" gap={5}>
        <Text type="kicker">Spacious</Text>
        <Text>80 px above and below, a 24 px gap.</Text>
      </Section>
    </Email>
  )
}
