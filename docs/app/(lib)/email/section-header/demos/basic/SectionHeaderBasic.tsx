import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { SectionHeader } from '@fairgarden/design/email/section-header'

export function SectionHeaderBasic() {
  return (
    <Email preview="Join us this winter" lang="en">
      <Section gap={4}>
        <SectionHeader eyebrow="Coming up" heading="Join us this winter" />
      </Section>
    </Email>
  )
}
