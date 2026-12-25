import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { SectionHeader } from '@fairgarden/design/email/section-header'

export function SectionHeaderGrounds() {
  return (
    <Email preview="Section heads on a tide band, a forest field and the night band" lang="en">
      <Ground preset="tide">
        <Section>
          <SectionHeader
            eyebrow="Upcoming"
            heading="Bird walk at Heron Bend"
            lede="Saturday, May 9, 7 am, from the Mill Road gate."
            seeAll={{ href: 'https://example.org/events', label: 'All events' }}
          />
        </Section>
      </Ground>
      <Section>
        <Ground kind="field" preset="forest">
          <SectionHeader kind="trailed" kicker="Thank you" heading="You kept the river wild" lede="Your spring gift protected 120 acres of floodplain forest." />
        </Ground>
      </Section>
      <Ground preset="night">
        <Section>
          <SectionHeader eyebrow="Members" heading="The annual meeting" lede="Join us at the Grange Hall on June 14." />
        </Section>
      </Ground>
    </Email>
  )
}
