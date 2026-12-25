import { Footer } from '@fairgarden/design/page/footer'

export function FooterBasic() {
  return (
    <Footer
      brand="Community Garden"
      sitemapLabel="Site"
      sitemap={[
        { label: 'Programs', href: '#programs', links: [] },
        { label: 'News', href: '#news', links: [] },
      ]}
      legalLabel="Legal"
      legal={[{ label: 'Privacy', href: '#privacy' }]}
      copyright="© 2027 Community Garden"
    />
  )
}
