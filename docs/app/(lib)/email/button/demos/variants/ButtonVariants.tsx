import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { Inline } from '@fairgarden/design/email/inline'
import { Text } from '@fairgarden/design/email/text'

export function ButtonVariants() {
  return (
    <Email preview="Buttons in email" lang="en">
      <Section gap={5}>
        <Text type="h2">Variants</Text>
        <Inline stack>
          <Button href="https://example.org/donate" variant="solid">
            Donate Now
          </Button>
          <Button href="https://example.org/about">Read Our Story</Button>
          <Button href="https://example.org/trails" variant="text" icon="chevron_right" iconPosition="end">
            See All Trails
          </Button>
        </Inline>
        <Text type="h2">Sizes</Text>
        <Inline stack>
          <Button href="https://example.org" size="sm">
            Small
          </Button>
          <Button href="https://example.org" size="md">
            Medium
          </Button>
          <Button href="https://example.org" size="lg">
            Large
          </Button>
          <Button href="https://example.org" size="xl" variant="solid">
            Extra Large
          </Button>
        </Inline>
        <Inline stack>
          <Button href="https://example.org/map.pdf" icon="download">
            Download Map
          </Button>
          <Button href="https://example.org/cancel" variant="outline" destructive>
            Cancel My Gift
          </Button>
        </Inline>
      </Section>
    </Email>
  )
}
