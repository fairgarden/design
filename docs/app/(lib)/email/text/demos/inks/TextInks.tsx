import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

function Inks() {
  return (
    <>
      <Text type="h2">The year in the floodplain</Text>
      <Text>Six hundred seedlings went in on a single Saturday, and four in five have taken.</Text>
      <Text type="caption" tone="muted">
        Survey by the Riverbend stewardship crew, October 2026
      </Text>
    </>
  )
}

export function TextInks() {
  return (
    <Email preview="Inks" ground="heather" lang="en">
      <Section gap={3}>
        <Inks />
      </Section>
      <Ground preset="night">
        <Section gap={3} density="compact">
          <Inks />
        </Section>
      </Ground>
    </Email>
  )
}
