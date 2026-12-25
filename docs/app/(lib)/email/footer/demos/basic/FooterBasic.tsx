import { Email } from '@fairgarden/design/email/email'
import { Footer } from '@fairgarden/design/email/footer'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

export function FooterBasic() {
  return (
    <Email preview="Thank you for your gift" lang="en">
      <Section gap={4}>
        <Text>Thank you for your gift.</Text>
      </Section>
      <Footer
        kind="minimal"
        brand={<Text type="itemhead">Riverbend Land Trust</Text>}
        address={['12 Mill Road', 'Riverbend, VT 05401']}
        legalLabel="Legal"
        legal={[
          { label: 'Unsubscribe', href: 'https://example.org/unsubscribe' },
          { label: 'Privacy', href: 'https://example.org/privacy' },
        ]}
      />
    </Email>
  )
}
