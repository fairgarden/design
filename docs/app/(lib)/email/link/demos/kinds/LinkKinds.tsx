import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Inline } from '@fairgarden/design/email/inline'
import { Link } from '@fairgarden/design/email/link'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

export function LinkKinds() {
  return (
    <Email preview="Links in email" lang="en">
      <Section gap={5}>
        <Text>
          The <Link href="https://example.org/report">2026 annual report</Link> is out, with a letter from our{' '}
          <Link href="https://example.org/board" external externalLabel="(external site)">
            board chair
          </Link>
          .
        </Text>
        <Link kind="standalone" href="https://example.org/events">
          All events
        </Link>
      </Section>
      <Ground preset="night">
        <Section density="compact">
          <Inline gap={5}>
            <Link kind="nav" list href="https://example.org/preferences">
              Email preferences
            </Link>
            <Link kind="nav" list href="https://example.org/privacy">
              Privacy
            </Link>
          </Inline>
        </Section>
      </Ground>
    </Email>
  )
}
