import * as React from 'react'
import { Button as EmailButton } from '@fairgarden/design/email/button'
import {
  Card as EmailCard,
  CardBody as EmailCardBody,
  CardFooter as EmailCardFooter,
  CardKicker as EmailCardKicker,
  CardMedia as EmailCardMedia,
  CardMeta as EmailCardMeta,
  CardTitle as EmailCardTitle,
  CardTitleLink as EmailCardTitleLink,
} from '@fairgarden/design/email/card'
import { Link as EmailLink } from '@fairgarden/design/email/link'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'
import { photo, title, type Content, type Kind } from './content'
import { WebCard } from './web'

/** A case's email card, the twin of WebCard. */
function EmailCase({ kind, content }: { kind: Kind; content: Content }) {
  return (
    <div data-testid="card">
      <EmailCard {...kind} disabled={content.disabled} primary={content.primary} secondary={content.secondary}>
        {content.media ? (
          <EmailCardMedia>
            {/* eslint-disable-next-line @next/next/no-img-element -- an email's photo is a plain img */}
            <img src={photo} alt="" width={552} height={368} />
          </EmailCardMedia>
        ) : null}
        {content.kicker ? <EmailCardKicker>{content.kicker}</EmailCardKicker> : null}
        <EmailCardTitle>
          <EmailCardTitleLink href="https://example.org/planting">{content.title ?? title}</EmailCardTitleLink>
        </EmailCardTitle>
        {content.meta ? <EmailCardMeta>{content.meta}</EmailCardMeta> : null}
        {content.body ? <EmailCardBody>{content.body}</EmailCardBody> : null}
        {content.footer === 'link' ? (
          <EmailCardFooter>
            <EmailLink kind="standalone" href="https://example.org/planting">
              Read More
            </EmailLink>
          </EmailCardFooter>
        ) : content.footer === 'button' ? (
          <EmailCardFooter>
            <EmailButton href="https://example.org/planting" size="sm">
              Sign Up
            </EmailButton>
          </EmailCardFooter>
        ) : null}
      </EmailCard>
    </div>
  )
}

/** The card's box and where its first text sits; the title link's inks and hover; each part's type and ink. */
function targets(content: Content, checks: { card?: Check[] } = {}) {
  const list: { web: Target; email: Target; checks: Check[] }[] = [
    { web: { testId: 'card' }, email: { testId: 'card' }, checks: checks.card ?? ['box', 'text'] },
    {
      web: { role: 'link', name: content.title ?? title },
      email: { role: 'link', name: content.title ?? title },
      checks: ['paint', 'type', 'decoration', 'hover'],
    },
  ]
  if (content.kicker) list.push({ web: { text: content.kicker }, email: { text: content.kicker }, checks: ['paint', 'type'] })
  if (content.meta) list.push({ web: { text: content.meta }, email: { text: content.meta }, checks: ['paint', 'type'] })
  if (content.body) list.push({ web: { text: content.body }, email: { text: content.body }, checks: ['paint', 'type', 'box'] })
  if (content.footer === 'button' && !content.disabled) {
    list.push({ web: { role: 'link', name: 'Sign Up' }, email: { role: 'link', name: 'Sign Up' }, checks: ['paint', 'box'] })
  }
  if (content.footer === 'link' && !content.disabled) {
    list.push({ web: { role: 'link', name: 'Read More' }, email: { role: 'link', name: 'Read More' }, checks: ['paint', 'box'] })
  }
  return list
}

const story: Content = {
  media: true,
  kicker: 'Volunteers',
  meta: 'May 17 · Riverside Garden',
  body: 'Forty neighbors planted 300 native shrubs along the creek in one morning.',
  footer: 'link',
}

const kinds: Record<string, { kind: Kind; content: Content }> = {
  bare: { kind: {}, content: story },
  faced: { kind: { faced: true }, content: { ...story, footer: 'button' } },
  block: { kind: { kind: 'block' }, content: { ...story, footer: 'button' } },
  entry: { kind: { kind: 'entry' }, content: { media: true, kicker: 'Volunteer' } },
  'faced-plain': { kind: { faced: true }, content: { meta: story.meta, body: story.body } },
  'block-plain': { kind: { kind: 'block' }, content: { body: story.body, footer: 'link' } },
  'entry-plain': { kind: { kind: 'entry' }, content: { kicker: 'Volunteer' } },
  'bare-disabled': { kind: {}, content: { ...story, disabled: true } },
  'faced-disabled': { kind: { faced: true }, content: { ...story, disabled: true } },
  'block-disabled': { kind: { kind: 'block' }, content: { ...story, disabled: true } },
  'entry-disabled': { kind: { kind: 'entry' }, content: { media: true, kicker: 'Volunteer', disabled: true } },
  'faced-long': {
    kind: { faced: true },
    content: {
      ...story,
      title: 'Forty neighbors, three hundred shrubs and one very muddy creek bank',
      body: 'The creek restoration crew met at dawn, split into six teams, and by noon every shrub from the spring nursery sale was in the ground along the north bank.',
    },
  },
  'faced-colors': { kind: { faced: true }, content: { ...story, primary: 'slate', secondary: 'blue' } },
}

export const cases: ParityCases = {}

// Every kind, plain and with each part, disabled, and with its own scales, on paper.
for (const [id, { kind, content }] of Object.entries(kinds)) {
  cases[id] = {
    web: () => <WebCard kind={kind} content={content} />,
    email: () => <EmailCase kind={kind} content={content} />,
    targets: targets(content),
  }
}

// The faced, bare, block and entry cards on every ground and field.
for (const { id, ground, field } of grounds) {
  for (const name of ['bare', 'faced', 'block', 'entry'] as const) {
    const { kind, content } = kinds[name]
    cases[`${name}-on-${id}`] = {
      ground,
      field,
      web: () => <WebCard kind={kind} content={content} />,
      email: () => <EmailCase kind={kind} content={content} />,
      targets: targets(content),
    }
  }
}
