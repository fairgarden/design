import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { SpecGrid, SpecGridItem } from '@fairgarden/design/email/spec-grid'

export function SpecGridBasic() {
  return (
    <Email preview="Your plot for spring" lang="en">
      <Section gap={4}>
        <SpecGrid>
          <SpecGridItem label="Plot">Bed A</SpecGridItem>
          <SpecGridItem label="Season">Spring 2027</SpecGridItem>
        </SpecGrid>
      </Section>
    </Email>
  )
}
