import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Footer } from '@fairgarden/design/email/footer'
import { Text } from '@fairgarden/design/email/text'

export function FooterMinimal() {
  return (
    <Email preview="Your gift receipt from Riverbend Land Trust" lang="en">
      <Section gap={5}>
        <Text type="h2">Thank you for your gift</Text>
        <Text>We received your gift of $50 on May 9, 2026. Keep this email as your receipt.</Text>
      </Section>
      <Footer
        kind="minimal"
        brand={
          <Text type="itemhead" as="p">
            Riverbend Land Trust
          </Text>
        }
        sitemap={[
          { label: 'Our work', href: 'https://example.org/work', links: [] },
          { label: 'Give', href: 'https://example.org/give', links: [] },
          { label: 'Contact', href: 'https://example.org/contact', links: [] },
        ]}
        legal={[
          { label: 'Manage preferences', href: 'https://example.org/preferences' },
          { label: 'Privacy', href: 'https://example.org/privacy' },
        ]}
        address={['12 Mill Road', 'Riverbend, VT 05401']}
        copyright="© 2026 Riverbend Land Trust"
        colophon="Riverbend Land Trust is a 501(c)(3) nonprofit; no goods or services were given for this gift."
        sitemapLabel="Site"
        legalLabel="Legal"
      />
    </Email>
  )
}
