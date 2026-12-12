import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { CTABlock } from '@fairgarden/design/email/cta-block'

export function CTABlockKinds() {
  return (
    <Email preview="Keep the river wild: every gift this month is matched" lang="en">
      <Section>
        <CTABlock
          kicker="Spring appeal"
          headline="Keep the river wild"
          support="Every gift this month is matched by the Alder Fund, up to $25,000."
          action={{ label: 'Give to the Spring Appeal', href: 'https://example.org/give' }}
          secondaryAction={{ label: 'See Where It Goes', href: 'https://example.org/report' }}
        />
      </Section>
      <Ground preset="white">
        <Section>
          <CTABlock
            kind="mission"
            kicker="Since 1987"
            headline="Land for everyone, forever"
            support="4,200 acres of river, forest and meadow, open to all."
            action={{ label: 'Become a Member', href: 'https://example.org/join' }}
          />
        </Section>
      </Ground>
    </Email>
  )
}
