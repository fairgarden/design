import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { Text } from '@fairgarden/design/email/text'

export function ButtonBasic() {
  return (
    <Email preview="Give to the spring appeal" lang="en">
      <Section gap={4}>
        <Text>The spring appeal is open.</Text>
        <Button href="https://example.org/give">Give Now</Button>
      </Section>
    </Email>
  )
}
