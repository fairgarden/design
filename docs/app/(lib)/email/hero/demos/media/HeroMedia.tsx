import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { Image } from '@fairgarden/design/email/image'
import { Text } from '@fairgarden/design/email/text'
import { Hero } from '@fairgarden/design/email/hero'

export function HeroMedia() {
  return (
    <Email
      preview="Our year at the pantry: 48,000 meals, and the neighbors who made them possible."
      lang="en"
    >
      <Ground preset="night">
        <Section>
          <Hero
            wayfinding="Annual report 2026"
            title="A year of full shelves"
            lede="48,000 meals, 212 volunteers and one very busy loading dock."
            actions={
              <Button href="https://example.org/annual-report" variant="solid" size="lg">
                Read the Report
              </Button>
            }
            photo={
              <Image
                src="https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1104&h=736&fit=crop"
                alt="Crates of carrots, cucumbers and chilies at the pantry’s market day"
                width={552}
                height={368}
              />
            }
            caption="Market day at the Riverbend pantry. Photo: A. Rivera"
          />
        </Section>
      </Ground>
      <Section>
        <Text>
          Thank you for a remarkable year. Inside the report: where every dollar went, the farms that grew our produce, and what
          we’re planning for 2027.
        </Text>
      </Section>
    </Email>
  )
}
