import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Badge } from '@fairgarden/design/email/badge'
import { Text } from '@fairgarden/design/email/text'

function Badges() {
  return (
    <Text type="bodyUi">
      <Badge>New</Badge> <Badge variant="solid">Featured</Badge> <Badge variant="sticker">Members only</Badge>{' '}
      <Badge status="warning">Pledge due</Badge>
    </Text>
  )
}

export function BadgeGrounds() {
  return (
    <Email preview="Badges on grounds" lang="en">
      <Section gap={5}>
        <Badges />
        <Ground kind="field" preset="forest">
          <Badges />
        </Ground>
        <Ground kind="field" preset="leaf">
          <Badges />
        </Ground>
      </Section>
      <Ground preset="night">
        <Section density="compact">
          <Badges />
        </Section>
      </Ground>
    </Email>
  )
}
