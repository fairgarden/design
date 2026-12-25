import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Badge } from '@fairgarden/design/email/badge'
import { Text } from '@fairgarden/design/email/text'

export function BadgeBasic() {
  return (
    <Email preview="Your membership is active" lang="en">
      <Section gap={4}>
        <Text>
          Your membership <Badge status="success">Active</Badge>
        </Text>
      </Section>
    </Email>
  )
}
