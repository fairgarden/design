import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { CTABlock } from '@fairgarden/design/email/cta-block'

export function CTABlockFields() {
  return (
    <Email preview="Double your gift today, or become a monthly steward" lang="en">
      <Section gap={7}>
        <CTABlock
          kind="saturated"
          kicker="48 hours left"
          headline="Double your gift today"
          support="A neighbor will match every gift until midnight Friday."
          action={{ label: 'Give Now', href: 'https://example.org/give' }}
        />
        <CTABlock
          kind="deep"
          kicker="Monthly stewards"
          headline="Care for the land all year"
          support="$15 a month keeps a mile of trail clear."
          action={{ label: 'Give Monthly', href: 'https://example.org/monthly' }}
          secondaryAction={{ label: 'Meet the Stewards', href: 'https://example.org/stewards' }}
        />
      </Section>
    </Email>
  )
}
