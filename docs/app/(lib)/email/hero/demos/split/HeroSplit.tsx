import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { Image } from '@fairgarden/design/email/image'
import { Text } from '@fairgarden/design/email/text'
import { Hero } from '@fairgarden/design/email/hero'

export function HeroSplit() {
  return (
    <Email preview="Join us for the spring planting day at the Mill Road garden." lang="en">
      <Section gap={5}>
        <Hero
          kind="split"
          wayfinding="You’re invited"
          title="Spring planting day at Mill Road"
          lede="Saturday, April 18, 9 am to noon. Bring gloves; we’ll bring the seedlings, the tools and the coffee."
          actions={
            <Button href="https://example.org/events/planting-day" variant="solid" size="lg">
              Save Your Spot
            </Button>
          }
          photo={
            <Image
              src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?w=1104&h=736&fit=crop"
              alt="Tomato and pepper seedlings in pots, ready to plant"
              width={552}
              height={368}
            />
          }
          caption="Seedlings from the community greenhouse. Photo: J. Lee"
        />
        <Text>
          Last spring forty neighbors planted three hundred seedlings in one morning. This year the beds are bigger, and every
          harvest goes to the Riverbend food pantry.
        </Text>
      </Section>
    </Email>
  )
}
