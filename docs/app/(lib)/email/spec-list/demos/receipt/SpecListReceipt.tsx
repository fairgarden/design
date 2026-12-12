import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { SpecList, SpecListItem } from '@fairgarden/design/email/spec-list'
import { Text } from '@fairgarden/design/email/text'

function Receipt() {
  return (
    <SpecList>
      <SpecListItem label="Amount">$250.00</SpecListItem>
      <SpecListItem label="Date">December 9, 2026</SpecListItem>
      <SpecListItem label="Payment method">Visa ending in 4242</SpecListItem>
      <SpecListItem label="Receipt number">FG-2026-004213</SpecListItem>
    </SpecList>
  )
}

export function SpecListReceipt() {
  return (
    <Email preview="Your receipt from Riverside Food Bank" lang="en">
      <Section gap={5}>
        <Text type="h2">Thank You, Maya</Text>
        <Text>Your gift to the winter food drive is on its way to the pantry shelves. Keep this receipt for your records.</Text>
        <Receipt />
      </Section>
      <Section padding="bottom">
        <Ground kind="field" preset="leaf">
          <Receipt />
        </Ground>
      </Section>
    </Email>
  )
}
