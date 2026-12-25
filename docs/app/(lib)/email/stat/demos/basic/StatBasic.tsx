import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Stat, StatBlock } from '@fairgarden/design/email/stat'

export function StatBasic() {
  return (
    <Email preview="This year’s nesting count" lang="en">
      <Section gap={4}>
        <StatBlock>
          <Stat label="Nesting pairs" value="42" />
          <Stat label="Acres protected" value="312" />
        </StatBlock>
      </Section>
    </Email>
  )
}
