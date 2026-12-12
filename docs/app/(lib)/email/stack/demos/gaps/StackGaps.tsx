import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Stack } from '@fairgarden/design/email/stack'
import { Text } from '@fairgarden/design/email/text'

export function StackGaps() {
  return (
    <Email preview="Stacks" lang="en">
      <Section gap={7}>
        <Stack gap={1}>
          <Text type="eyebrow" tone="muted">
            Saturday, April 18
          </Text>
          <Text type="itemhead">Spring planting</Text>
        </Stack>
        <Stack gap={3}>
          <Text>Two stacks in a Section with a 32 px gap: the first holds its eyebrow 4 px from its head.</Text>
          <Text>This one spaces its paragraphs 16 px apart.</Text>
        </Stack>
      </Section>
    </Email>
  )
}
