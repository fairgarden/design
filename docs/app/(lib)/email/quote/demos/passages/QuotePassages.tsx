import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Link } from '@fairgarden/design/email/link'
import { Text } from '@fairgarden/design/email/text'
import { Quote, QuoteAttribution, QuoteSource, QuoteText } from '@fairgarden/design/email/quote'

export function QuotePassages() {
  return (
    <Email preview="The meadow, three years on">
      <Section gap={5}>
        <Quote kind="epigraph">
          <QuoteText>
            Every trail is a promise to come back.
          </QuoteText>
        </Quote>
        <Text>
          Three years ago the north field was mown turf. This spring it held 40 native species, and the
          bobolinks came back to nest.
        </Text>
        <Quote kind="pull">
          <QuoteText>
            “A meadow is a slow argument with the forest.”
          </QuoteText>
        </Quote>
        <Text>We burn a third of it each March, which is what the handbook we work from advises:</Text>
        <Quote kind="block">
          <QuoteText cite="https://example.org/handbook">
            {[
              'Burning in late winter keeps woody shrubs back and lets the prairie grasses take the light first.',
              'Within three seasons the native seed bank does the rest.',
            ]}
          </QuoteText>
          <QuoteAttribution>
            <QuoteSource>
              <Link href="https://example.org/handbook">Prairie Management Handbook</Link>
            </QuoteSource>
          </QuoteAttribution>
        </Quote>
      </Section>
    </Email>
  )
}
