import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

export function GroundBasic() {
  return (
    <Email preview="Gate hours" lang="en">
      <Ground kind="field" preset="forest">
        <Section gap={4}>
          <Text>Gates open at 7:00 and close at dusk.</Text>
        </Section>
      </Ground>
    </Email>
  )
}
