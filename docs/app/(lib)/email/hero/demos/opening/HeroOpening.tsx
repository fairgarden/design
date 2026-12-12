import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { Text } from '@fairgarden/design/email/text'
import { Hero } from '@fairgarden/design/email/hero'

export function HeroOpening() {
  return (
    <Email preview="Thank you for your monthly gift of $25 to Riverbend Land Trust." lang="en">
      <Section gap={5}>
        <Hero
          wayfinding="Monthly gift confirmed"
          title="Thank you for giving every month, Maria"
          lede="Your monthly gift of $25 is all set. Your next gift will be on January 9."
          actions={
            <>
              <Button href="https://example.org/impact" variant="solid" size="lg">
                See Your Impact
              </Button>
              <Button href="https://example.org/account/gifts" size="lg">
                Manage Your Gift
              </Button>
            </>
          }
        />
        <Text>
          Recurring gifts are the steadiest support we have: they let us plan the year ahead and keep our promises to the
          neighbors who count on the pantry every week.
        </Text>
      </Section>
    </Email>
  )
}
