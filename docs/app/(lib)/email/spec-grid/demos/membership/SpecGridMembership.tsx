import * as React from 'react'
import { Button } from '@fairgarden/design/email/button'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { SpecGrid, SpecGridItem } from '@fairgarden/design/email/spec-grid'
import { Stack } from '@fairgarden/design/email/stack'
import { Text } from '@fairgarden/design/email/text'

export function SpecGridMembership() {
  return (
    <Email preview="Your Steward membership ends on December 31" lang="en">
      <Section>
        <Ground kind="field" preset="forest">
          <Stack gap={5}>
            <Text type="eyebrow" as="h2">
              Your membership
            </Text>
            <SpecGrid>
              <SpecGridItem label="Member">Maya Okafor</SpecGridItem>
              <SpecGridItem label="Level">Steward</SpecGridItem>
              <SpecGridItem label="Member since">2019</SpecGridItem>
              <SpecGridItem label="Expires">December 31, 2026</SpecGridItem>
              <SpecGridItem label="Member number">RFB-004213</SpecGridItem>
              <SpecGridItem label="Renewal">$60.00 a year</SpecGridItem>
            </SpecGrid>
            <Button href="https://riverside.example.org/renew" variant="solid" size="lg">
              Renew Membership
            </Button>
          </Stack>
        </Ground>
      </Section>
    </Email>
  )
}
