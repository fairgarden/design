import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'
import { Button } from '@fairgarden/design/email/button'
import { Link } from '@fairgarden/design/email/link'

export function EmailComplete() {
  return (
    <Email
      preview="The spring planting is on: 40 volunteers, 600 seedlings, one Saturday."
      ground="meadow"
      lang="en"
    >
      <Section>
        <Text type="eyebrow" tone="muted">
          Riverbend Land Trust
        </Text>
        <Text type="display">Spring planting is on</Text>
        <Text type="lead">Join forty neighbors on Saturday, April 18, to put 600 native seedlings into the floodplain.</Text>
        <Text>
          We meet at the Mill Road trailhead at 9 a.m. Gloves, tools and lunch are on us; bring water and boots you
          don&rsquo;t mind muddy. Read <Link href="https://example.org/floodplain">why the floodplain matters</Link>.
        </Text>
        <Button href="https://example.org/volunteer" variant="solid" size="lg">
          Save Your Spot
        </Button>
      </Section>
      <Ground preset="night">
        <Section density="compact">
          <Text type="small" tone="muted">
            Riverbend Land Trust · 12 Mill Road, Riverbend, OR 97000
          </Text>
        </Section>
      </Ground>
    </Email>
  )
}
