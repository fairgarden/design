import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Ground } from '@fairgarden/design/email/ground'
import { Text } from '@fairgarden/design/email/text'
import {
  Quote,
  QuoteAttribution,
  QuoteName,
  QuotePortrait,
  QuoteRole,
  QuoteText,
} from '@fairgarden/design/email/quote'

export function QuoteTestimonials() {
  return (
    <Email preview="What our neighbors say about the pantry" lang="en">
      <Ground preset="meadow">
        <Section>
          <Quote kind="band">
            <QuoteText>
              “The pantry kept my kids fed through the winter. Now I volunteer there on Saturdays.”
            </QuoteText>
            <QuoteAttribution>
              <QuoteName>Maria Santos</QuoteName>
              <QuoteRole>Pantry guest and volunteer</QuoteRole>
            </QuoteAttribution>
          </Quote>
        </Section>
      </Ground>
      <Section gap={5}>
        <Text type="h2">Why they give</Text>
        <Quote kind="framed">
          <QuoteText>
            I give monthly because I can see where it goes: the beds, the tools, the food on the pantry shelves.
          </QuoteText>
          <QuoteAttribution>
            <QuotePortrait>BO</QuotePortrait>
            <QuoteName>Ben Okafor</QuoteName>
            <QuoteRole>Monthly donor since 2021</QuoteRole>
          </QuoteAttribution>
        </Quote>
        <Ground kind="field" preset="forest">
          <Quote kind="framed">
            <QuoteText>
              Worth every early start.
            </QuoteText>
            <QuoteAttribution>
              <QuoteName>Mei Lin</QuoteName>
              <QuoteRole>Trail crew lead</QuoteRole>
            </QuoteAttribution>
          </Quote>
        </Ground>
      </Section>
    </Email>
  )
}
