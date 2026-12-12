import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Button } from '@fairgarden/design/email/button'
import { Inline } from '@fairgarden/design/email/inline'
import { Section } from '@fairgarden/design/email/section'

export function InlineActions() {
  return (
    <Email preview="A row of actions" lang="en">
      <Section gap={5}>
        <Inline>
          <Button href="https://example.org/monthly" variant="solid">
            Give Monthly
          </Button>
          <Button href="https://example.org/once">Give Once</Button>
        </Inline>
        <Inline stack>
          <Button href="https://example.org/rsvp" variant="solid">
            I&rsquo;ll Be There
          </Button>
          <Button href="https://example.org/calendar">Add to Calendar</Button>
        </Inline>
      </Section>
    </Email>
  )
}
