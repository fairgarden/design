import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Footer, FooterBlock, type SitemapSection } from '@fairgarden/design/page/footer'
import { Button as EmailButton } from '@fairgarden/design/email/button'
import { Footer as EmailFooter, FooterBlock as EmailFooterBlock } from '@fairgarden/design/email/footer'
import { Text } from '@fairgarden/design/email/text'
import typeStyles from '@fairgarden/design/utils/type.module.css'
import type { BandPreset } from '@fairgarden/design/foundations/ground'
import type { Check, ParityCases, Target } from '../parity'

export const cases: ParityCases = {}

const sitemap: SitemapSection[] = [
  {
    label: 'Our work',
    href: 'https://example.org/work',
    links: [
      { label: 'Trails', href: 'https://example.org/trails' },
      { label: 'Conservation', href: 'https://example.org/conservation' },
    ],
  },
  {
    label: 'Get involved',
    href: 'https://example.org/involved',
    links: [
      { label: 'Volunteer days', href: 'https://example.org/volunteer' },
      { label: 'Events', href: 'https://example.org/events' },
    ],
  },
]
const contact = [
  { value: 'hello@riverbend.org', href: 'mailto:hello@riverbend.org' },
  { value: '(802) 555-0142', href: 'tel:+18025550142' },
]
const social = [
  { label: 'Instagram', href: 'https://example.org/instagram' },
  { label: 'Bluesky', href: 'https://example.org/bluesky' },
]
const legal = [
  { label: 'Manage preferences', href: 'https://example.org/preferences' },
  { label: 'Unsubscribe', href: 'https://example.org/unsubscribe' },
  { label: 'Privacy', href: 'https://example.org/privacy' },
]
export const address = '12 Mill Road, Riverbend, VT 05401'
export const copyright = '© 2026 Riverbend Land Trust'
export const colophon = 'You receive this because you gave to the Spring Appeal.'
export const blockBody = 'Join a trail crew on the first Saturday of each month.'

const target = (web: Target, checks: Check[], email: Target = web) => ({ web, email, checks })
const link = (name: string): Target => ({ role: 'link', name })

const parts = [
  target({ text: 'Riverbend Land Trust' }, ['paint', 'type']),
  target({ text: address }, ['paint', 'type']),
  target(link('hello@riverbend.org'), ['paint', 'type', 'decoration', 'hover']),
  target(link('Instagram'), ['paint', 'type', 'box', 'hover']),
  target(link('Our work'), ['paint', 'type', 'box', 'text', 'hover']),
  target(link('Trails'), ['paint', 'type', 'box', 'text', 'hover']),
  target(link('Unsubscribe'), ['paint', 'type', 'box', 'text', 'hover']),
  target({ text: copyright }, ['paint', 'type']),
  target({ text: colophon }, ['paint', 'type']),
]

// The field-guide footer on its night band, and on page grounds.
for (const preset of ['night', 'paper', 'tide'] as BandPreset[]) {
  cases[`guide-${preset}`] = {
    web: () => (
      <Footer
        preset={preset}
        brand={<p className={typeStyles.typeItemhead} style={{ margin: 0 }}>Riverbend Land Trust</p>}
        blocks={
          <FooterBlock icon="mail" heading="Volunteer with us" action={<Button variant="solid">Sign Up</Button>}>
            {blockBody}
          </FooterBlock>
        }
        address={address}
        contact={contact}
        social={social}
        sitemap={sitemap}
        legal={legal}
        copyright={copyright}
        colophon={colophon}
        sitemapLabel="Site"
        legalLabel="Legal"
      />
    ),
    email: () => (
      <EmailFooter
        preset={preset}
        brand={<Text type="itemhead" as="p">Riverbend Land Trust</Text>}
        blocks={
          <EmailFooterBlock
            icon="mail"
            heading="Volunteer with us"
            action={
              <EmailButton href="https://example.org/volunteer" variant="solid">
                Sign Up
              </EmailButton>
            }
          >
            {blockBody}
          </EmailFooterBlock>
        }
        address={address}
        contact={contact}
        social={social}
        sitemap={sitemap}
        legal={legal}
        copyright={copyright}
        colophon={colophon}
        sitemapLabel="Site"
        legalLabel="Legal"
      />
    ),
    targets: [
      target({ role: 'heading', name: 'Volunteer with us' }, ['paint', 'type']),
      target({ text: blockBody }, ['paint', 'type']),
      target({ role: 'button', name: 'Sign Up' }, ['paint', 'box', 'hover'], link('Sign Up')),
      ...parts,
    ],
  }
}

// The minimal footer: one link line, the legal row and the colophon.
for (const preset of ['paper', 'night'] as BandPreset[]) {
  cases[`minimal-${preset}`] = {
    web: () => (
      <Footer
        kind="minimal"
        preset={preset}
        brand={<p className={typeStyles.typeItemhead} style={{ margin: 0 }}>Riverbend Land Trust</p>}
        sitemap={sitemap}
        legal={legal}
        copyright={copyright}
        colophon={colophon}
        sitemapLabel="Site"
        legalLabel="Legal"
      />
    ),
    email: () => (
      <EmailFooter
        kind="minimal"
        preset={preset}
        brand={<Text type="itemhead" as="p">Riverbend Land Trust</Text>}
        sitemap={sitemap}
        legal={legal}
        copyright={copyright}
        colophon={colophon}
        sitemapLabel="Site"
        legalLabel="Legal"
      />
    ),
    targets: [
      target({ text: 'Riverbend Land Trust' }, ['paint', 'type']),
      target(link('Our work'), ['paint', 'type', 'box', 'text', 'hover']),
      target(link('Get involved'), ['paint', 'type', 'box', 'text', 'hover']),
      target(link('Manage preferences'), ['paint', 'type', 'box', 'text', 'hover']),
      target({ text: copyright }, ['paint', 'type']),
      target({ text: colophon }, ['paint', 'type']),
    ],
  }
}
