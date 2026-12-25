import {
  Quote,
  QuoteAttribution,
  QuoteName,
  QuoteText,
} from '@fairgarden/design/content/quote'

export function QuoteBasic() {
  return (
    <Quote kind="framed">
      <QuoteText>
        <p>“Worth every early start.”</p>
      </QuoteText>
      <QuoteAttribution>
        <QuoteName>Mei Lin</QuoteName>
      </QuoteAttribution>
    </Quote>
  )
}
