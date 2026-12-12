import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Link } from '@fairgarden/design/email/link'
import { Section } from '@fairgarden/design/email/section'
import { SpecGrid, SpecGridItem } from '@fairgarden/design/email/spec-grid'
import { Text } from '@fairgarden/design/email/text'

export function SpecGridEvent() {
  return (
    <Email preview="Winter tree planting: Saturday, January 17, at Mill Road Barn" lang="en">
      <Section gap={5}>
        <Text type="h2">Winter Tree Planting</Text>
        <Text>
          Help us put 400 native saplings in the ground along the creek before the spring thaw. No experience needed: crew leads
          will show you how.
        </Text>
        <SpecGrid label="Event details">
          <SpecGridItem label="When">
            Saturday, January 17, 2027
            <br />9 a.m. to noon EST
          </SpecGridItem>
          <SpecGridItem label="Where">
            Mill Road Barn
            <br />
            412 Mill Road, Linden
            <br />
            <Link href="https://maps.example.org/mill-road-barn">Get directions</Link>
          </SpecGridItem>
          <SpecGridItem label="Cost">Free; lunch provided</SpecGridItem>
          <SpecGridItem label="Volunteers" estimated>
            60 people
          </SpecGridItem>
          <SpecGridItem label="Contact" icon="mail">
            <Link href="mailto:trees@riverside.example.org">trees@riverside.example.org</Link>
          </SpecGridItem>
        </SpecGrid>
      </Section>
    </Email>
  )
}
