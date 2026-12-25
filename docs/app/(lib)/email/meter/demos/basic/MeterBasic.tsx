import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Meter } from '@fairgarden/design/email/meter'

export function MeterBasic() {
  return (
    <Email preview="The spring appeal is at 72%" lang="en">
      <Section gap={4}>
        <Meter label="Spring appeal" value={72} />
      </Section>
    </Email>
  )
}
