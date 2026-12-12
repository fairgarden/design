import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'
import { Button } from '@fairgarden/design/email/button'

export function GroundKinds() {
  return (
    <Email preview="Grounds in email" lang="en">
      <Section gap={5}>
        <Text type="h2">On paper</Text>
        <Ground kind="field" preset="forest">
          <Text type="kicker" tone="heading">
            Every dollar plants a tree
          </Text>
          <Text>Your gift before June 30 is matched by the Alder Foundation.</Text>
          <Button href="https://example.org/give" variant="solid">
            Double Your Gift
          </Button>
        </Ground>
        <Ground kind="field" preset="leaf">
          <Text>On leaf, one ink carries everything, and the action is the ink pill.</Text>
          <Button href="https://example.org/give" variant="solid">
            Give Today
          </Button>
        </Ground>
      </Section>
      <Ground preset="tide">
        <Section density="compact">
          <Text>A tide band between two paper sections: a page ground, so it follows the reader&rsquo;s mode.</Text>
        </Section>
      </Ground>
      <Ground preset="night">
        <Section density="compact">
          <Text>The night band, dark in both modes: for the footer.</Text>
        </Section>
      </Ground>
    </Email>
  )
}
