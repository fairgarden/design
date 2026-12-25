import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Link } from '@fairgarden/design/email/link'
import { Text } from '@fairgarden/design/email/text'

export function LinkBasic() {
  return (
    <Email preview="Find a garden near you" lang="en">
      <Section gap={4}>
        <Text>
          <Link href="https://example.org/gardens">Find a garden</Link> near
          you.
        </Text>
      </Section>
    </Email>
  )
}
