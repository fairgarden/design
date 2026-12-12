import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { SectionHeader } from '@fairgarden/design/email/section-header'
import { Text } from '@fairgarden/design/email/text'

export function SectionHeaderKinds() {
  return (
    <Email preview="Spring on the river, a new trail and where your gifts went" lang="en">
      <Section gap={5}>
        <SectionHeader
          eyebrow="From the field"
          heading="Spring on the river"
          lede="Volunteers cleared four miles of the river path and planted 600 willows along the bank."
          seeAll={{ href: 'https://example.org/stories', label: 'All stories' }}
        />
      </Section>
      <Section gap={5}>
        <SectionHeader
          kind="trailed"
          kicker="Field notes"
          heading="What the heron count told us"
          lede="Forty-one nests this year, the most since the trust began counting."
        />
      </Section>
      <Section>
        <SectionHeader kind="scene" heading="Walk the new Heron Bend trail" lede="Guided walks every Saturday in May, all ages welcome.">
          <Button href="https://example.org/walks" variant="solid">
            Save a Spot
          </Button>
        </SectionHeader>
      </Section>
      <Section gap={5}>
        <SectionHeader kind="technical" number="03" eyebrow="Finances" heading="Where each gift went" level="module" />
        <Text>Eighty-four cents of every dollar went straight to land and water: stewardship, trails and the two new easements.</Text>
      </Section>
    </Email>
  )
}
