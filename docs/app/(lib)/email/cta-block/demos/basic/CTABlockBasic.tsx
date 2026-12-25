import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { CTABlock } from '@fairgarden/design/email/cta-block'

export function CTABlockBasic() {
  return (
    <Email preview="Find a garden near you" lang="en">
      <Section gap={4}>
        <CTABlock
          headline="Find a garden near you"
          action={{ label: 'Find a Garden', href: 'https://example.org/find' }}
        />
      </Section>
    </Email>
  )
}
