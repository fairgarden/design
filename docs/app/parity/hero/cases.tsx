import * as React from 'react'
import { Button as EmailButton } from '@fairgarden/design/email/button'
import { Hero as EmailHero } from '@fairgarden/design/email/hero'
import { Image as EmailImage } from '@fairgarden/design/email/image'
import type { Check, ParityCases, Target } from '../parity'
import { action, alt, caption, eyebrow, lede, photo, title, twin, type Content } from './content'
import { WebHero } from './web'

/** A case's email hero, the twin of WebCase. */
function EmailCase({ content }: { content: Content }) {
  const actions =
    content.actions === 'xl' ? (
      <EmailButton href="https://example.org/receipt" variant="solid" size="xl">
        {action}
      </EmailButton>
    ) : content.actions ? (
      <>
        <EmailButton href="https://example.org/give" variant="solid" size="lg">
          {action}
        </EmailButton>
        {content.actions === 'two' ? (
          <EmailButton href="https://example.org/report" size="lg">
            {twin}
          </EmailButton>
        ) : null}
      </>
    ) : undefined
  const image = content.photo ? (
    <EmailImage src={photo} alt={content.photo === 'decorative' ? '' : alt} width={552} height={368} />
  ) : undefined
  const common = {
    primary: content.primary,
    secondary: content.secondary,
    transactional: content.actions === 'xl',
    wayfinding: content.eyebrow ? eyebrow : undefined,
    title,
    lede: content.lede ? lede : undefined,
    actions,
    caption: content.caption ? caption : undefined,
  }
  return (
    <div data-testid="hero">
      {content.kind === 'split' ? <EmailHero {...common} kind="split" photo={image} /> : <EmailHero {...common} photo={image} />}
    </div>
  )
}

const target = (web: Target, checks: Check[]) => ({ web, email: web, checks })

/** Each part's ink and type; the actions' fill, edge, size and hover. */
function targets(content: Content) {
  return [
    ...(content.eyebrow ? [target({ text: eyebrow }, ['paint', 'type'])] : []),
    target({ role: 'heading', name: title }, ['paint', 'type']),
    ...(content.lede ? [target({ text: lede }, ['paint', 'type'])] : []),
    ...(content.actions ? [target({ role: 'link', name: action }, ['paint', 'type', 'box', 'hover'])] : []),
    ...(content.actions === 'two' ? [target({ role: 'link', name: twin }, ['paint', 'box', 'hover'])] : []),
    ...(content.caption ? [target({ text: caption }, ['paint', 'type'])] : []),
  ]
}

const opening: Content = { eyebrow: true, lede: true, actions: 'two' }

const contents: Record<string, Content> = {
  editorial: opening,
  'editorial-title': {},
  'editorial-lede': { eyebrow: true, lede: true },
  'editorial-one': { lede: true, actions: 'one' },
  transactional: { eyebrow: true, lede: true, actions: 'xl' },
  colors: { ...opening, primary: 'slate', secondary: 'blue' },
  media: { ...opening, photo: 'photo', caption: true },
  'media-plain': { lede: true, photo: 'photo' },
  split: { ...opening, kind: 'split', photo: 'photo', caption: true },
  'split-lede': { eyebrow: true, lede: true, kind: 'split', photo: 'photo', caption: true },
  'split-decorative': { eyebrow: true, lede: true, kind: 'split', photo: 'decorative', caption: true },
}

export const cases: ParityCases = {}

// Every build, plain and with each part, on paper.
for (const [id, content] of Object.entries(contents)) {
  cases[id] = {
    web: () => <WebHero content={content} />,
    email: () => <EmailCase content={content} />,
    targets: targets(content),
  }
}

// The opening, the media hero and the split hero on every page ground and the night band.
for (const ground of ['white', 'tide', 'meadow', 'pollen', 'apricot', 'rose', 'heather', 'night'] as const) {
  for (const name of ['editorial', 'media', 'split'] as const) {
    const content = contents[name]
    cases[`${name}-on-${ground}`] = {
      ground,
      // The web hero's band takes the page ground it sits on; the night band is named.
      web: () => <WebHero content={content} preset={ground === 'night' ? 'night' : undefined} />,
      email: () => <EmailCase content={content} />,
      targets: targets(content),
    }
  }
}
