import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Separator } from '@fairgarden/design/email/separator'
import { Text } from '@fairgarden/design/email/text'

export function SeparatorVariants() {
  return (
    <Email preview="Separators" lang="en">
      <Section gap={5}>
        <Text type="caption">rule</Text>
        <Separator />
        <Text type="caption">hairline</Text>
        <Separator variant="hairline" />
        <Text type="caption">doubleHair</Text>
        <Separator variant="doubleHair" />
        <Text type="caption">ruleDot</Text>
        <Separator variant="ruleDot" />
      </Section>
    </Email>
  )
}
