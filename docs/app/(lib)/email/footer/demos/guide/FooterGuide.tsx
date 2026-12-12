import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { Footer, FooterBlock } from '@fairgarden/design/email/footer'
import { Text } from '@fairgarden/design/email/text'

export function FooterGuide() {
  return (
    <Email preview="Riverbend Land Trust: the May newsletter" lang="en">
      <Section>
        <Text>Thank you for reading. See you on the trail.</Text>
      </Section>
      <Footer
        brand={
          <Text type="itemhead" as="p">
            Riverbend Land Trust
          </Text>
        }
        blocks={
          <FooterBlock
            icon="mail"
            heading="Volunteer with us"
            action={
              <Button href="https://example.org/volunteer" variant="solid">
                Join a Trail Crew
              </Button>
            }
          >
            Crews meet on the first Saturday of each month.
          </FooterBlock>
        }
        address={['12 Mill Road', 'Riverbend, VT 05401']}
        contact={[
          { value: 'hello@riverbend.org', href: 'mailto:hello@riverbend.org' },
          { value: '(802) 555-0142', href: 'tel:+18025550142' },
        ]}
        social={[
          { label: 'Instagram', href: 'https://example.org/instagram' },
          { label: 'Bluesky', href: 'https://example.org/bluesky' },
        ]}
        sitemap={[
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
              { label: 'Events', href: 'https://example.org/events' },
              { label: 'Give', href: 'https://example.org/give' },
            ],
          },
        ]}
        legal={[
          { label: 'Manage preferences', href: 'https://example.org/preferences' },
          { label: 'Unsubscribe', href: 'https://example.org/unsubscribe' },
          { label: 'Privacy', href: 'https://example.org/privacy' },
        ]}
        copyright="© 2026 Riverbend Land Trust, a 501(c)(3) nonprofit"
        colophon="You receive this because you joined the trust's mailing list."
        sitemapLabel="Site"
        legalLabel="Legal"
      />
    </Email>
  )
}
