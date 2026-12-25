import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import {
  Quote,
  QuoteAttribution,
  QuoteName,
  QuoteText,
} from '@fairgarden/design/email/quote'

export function QuoteBasic() {
  return (
    <Email preview="From a volunteer" lang="en">
      <Section gap={4}>
        <Quote kind="framed">
          <QuoteText>“Worth every early start.”</QuoteText>
          <QuoteAttribution>
            <QuoteName>Mei Lin</QuoteName>
          </QuoteAttribution>
        </Quote>
      </Section>
    </Email>
  )
}
