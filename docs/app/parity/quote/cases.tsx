import * as React from 'react'
import { Link } from '@fairgarden/design/actions/link'
import {
  Quote,
  QuoteAttribution,
  QuoteName,
  QuotePortrait,
  QuoteRole,
  QuoteSource,
  QuoteText,
  type QuoteKind,
} from '@fairgarden/design/content/quote'
import { AvatarFallback } from '@fairgarden/design/feedback/avatar'
import { Link as EmailLink } from '@fairgarden/design/email/link'
import {
  Quote as EmailQuote,
  QuoteAttribution as EmailQuoteAttribution,
  QuoteName as EmailQuoteName,
  QuotePortrait as EmailQuotePortrait,
  QuoteRole as EmailQuoteRole,
  QuoteSource as EmailQuoteSource,
  QuoteText as EmailQuoteText,
} from '@fairgarden/design/email/quote'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'

interface Content {
  words: string[]
  name?: string
  role?: string
  portrait?: string
  source?: string
  duplicate?: boolean
}

const testimonial: Content = {
  words: ['“The pantry kept my kids fed through the winter. Now I volunteer there on Saturdays.”'],
  name: 'Maria Santos',
  role: 'Pantry guest and volunteer',
}

const contents: Record<string, { kind: QuoteKind; content: Content }> = {
  band: { kind: 'band', content: testimonial },
  'band-portrait': { kind: 'band', content: { ...testimonial, portrait: 'MS' } },
  framed: { kind: 'framed', content: { ...testimonial, words: ['The crew days are the best three hours of my month.'], name: 'Ben Okafor', role: 'Trail crew lead' } },
  'framed-portrait': {
    kind: 'framed',
    content: { words: ['The crew days are the best three hours of my month.'], name: 'Ben Okafor', role: 'Trail crew lead', portrait: 'BO' },
  },
  'framed-name': { kind: 'framed', content: { words: ['Worth every early start.'], name: 'Mei Lin' } },
  pull: { kind: 'pull', content: { words: ['“A meadow is a slow argument with the forest.”'] } },
  'pull-duplicate': { kind: 'pull', content: { words: ['“Every gift is planted twice.”'], duplicate: true } },
  block: {
    kind: 'block',
    content: {
      words: [
        'Burning in late winter keeps woody shrubs back and lets the prairie grasses take the light first.',
        'Within three seasons the native seed bank does the rest.',
      ],
      source: 'Prairie Management Handbook',
    },
  },
  epigraph: { kind: 'epigraph', content: { words: ['Every trail is a promise to come back.'] } },
}

/** A case's web quote. */
function WebCase({ kind, content }: { kind: QuoteKind; content: Content }) {
  const quote = (children: React.ReactNode) =>
    kind === 'pull' ? <Quote kind="pull" duplicate={content.duplicate}>{children}</Quote> : <Quote kind={kind}>{children}</Quote>
  return (
    <div data-testid="quote">
      {quote(
        <>
          <QuoteText>
            {content.words.map((words) => (
              <p key={words}>{words}</p>
            ))}
          </QuoteText>
          {content.name || content.source ? (
            <QuoteAttribution>
              {content.portrait ? (
                <QuotePortrait>
                  <AvatarFallback>{content.portrait}</AvatarFallback>
                </QuotePortrait>
              ) : null}
              {content.name ? <QuoteName>{content.name}</QuoteName> : null}
              {content.role ? <QuoteRole>{content.role}</QuoteRole> : null}
              {content.source ? (
                <QuoteSource>
                  <Link href="https://example.org/handbook">{content.source}</Link>
                </QuoteSource>
              ) : null}
            </QuoteAttribution>
          ) : null}
        </>
      )}
    </div>
  )
}

/** A case's email quote, the twin of WebCase. */
function EmailCase({ kind, content }: { kind: QuoteKind; content: Content }) {
  const quote = (children: React.ReactNode) =>
    kind === 'pull' ? (
      <EmailQuote kind="pull" duplicate={content.duplicate}>
        {children}
      </EmailQuote>
    ) : (
      <EmailQuote kind={kind}>{children}</EmailQuote>
    )
  return (
    <div data-testid="quote">
      {quote(
        <>
          <EmailQuoteText>
            {content.words.map((words) => (
              <p key={words}>{words}</p>
            ))}
          </EmailQuoteText>
          {content.name || content.source ? (
            <EmailQuoteAttribution>
              {content.portrait ? <EmailQuotePortrait>{content.portrait}</EmailQuotePortrait> : null}
              {content.name ? <EmailQuoteName>{content.name}</EmailQuoteName> : null}
              {content.role ? <EmailQuoteRole>{content.role}</EmailQuoteRole> : null}
              {content.source ? (
                <EmailQuoteSource>
                  <EmailLink href="https://example.org/handbook">{content.source}</EmailLink>
                </EmailQuoteSource>
              ) : null}
            </EmailQuoteAttribution>
          ) : null}
        </>
      )}
    </div>
  )
}

/** The quote's box and where its words start; each part's type and ink; the source link's hover. */
function targets(content: Content) {
  const list: { web: Target; email: Target; checks: Check[] }[] = [
    { web: { testId: 'quote' }, email: { testId: 'quote' }, checks: ['box', 'text'] },
  ]
  content.words.forEach((words) => list.push({ web: { text: words }, email: { text: words }, checks: ['paint', 'type'] }))
  if (content.name) list.push({ web: { text: content.name }, email: { text: content.name }, checks: ['paint', 'type'] })
  if (content.role) list.push({ web: { text: content.role }, email: { text: content.role }, checks: ['paint', 'type'] })
  if (content.portrait) {
    list.push({ web: { text: content.portrait }, email: { text: content.portrait }, checks: ['paint', 'type', 'box', 'text'] })
  }
  if (content.source) {
    list.push({
      web: { role: 'link', name: content.source },
      email: { role: 'link', name: content.source },
      checks: ['paint', 'type', 'decoration', 'hover'],
    })
  }
  return list
}

export const cases: ParityCases = {}

// Every kind on paper.
for (const [id, { kind, content }] of Object.entries(contents)) {
  cases[id] = {
    web: () => <WebCase kind={kind} content={content} />,
    email: () => <EmailCase kind={kind} content={content} />,
    targets: targets(content),
  }
}

// The testimonials and the blockquote on every ground and field.
for (const { id, ground, field } of grounds) {
  for (const name of ['band-portrait', 'framed-portrait', 'block'] as const) {
    const { kind, content } = contents[name]
    cases[`${name}-on-${id}`] = {
      ground,
      field,
      web: () => <WebCase kind={kind} content={content} />,
      email: () => <EmailCase kind={kind} content={content} />,
      targets: targets(content),
    }
  }
}
