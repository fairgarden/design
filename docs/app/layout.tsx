import type { Metadata } from 'next'
import '@fairgarden/design/utils/global.css'
import '@fairgarden/design/utils/fonts'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { DocumentHead } from '@fairgarden/design/utils/document'
import { preloadCoreFonts } from './fontPreloads'

// As wide as the device, at scale 1.
export { viewport } from '@fairgarden/design/utils/document'

export const metadata: Metadata = {
  title: '@fairgarden/design',
  description: 'The FairGarden design system: React components built on Base UI.',
}

/**
 * What every page needs, the docs and the demo previews alike: the global
 * stylesheet (tokens, the Radix scales, the follow-OS mode and the roles),
 * the fonts, the document's head tags (`text-scale`, so text follows the
 * reader's text size) and viewport, and `ClientProvider`, which gives the
 * components the locale and its direction.
 *
 * The four core font faces are preloaded, so text usually paints in its
 * webfont first; the fonts module's metric-matched fallbacks keep any late
 * swap from moving a line [D201].
 *
 * The rest sits below this layout. The docs pages are the `(lib)` group,
 * whose layout adds the chrome and the providers only the docs use (the
 * code engine, the toast bar). The full-page demo previews are `preview/`,
 * a chromeless layout of their own, outside the docs.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  preloadCoreFonts()
  return (
    // The reset scrolls smoothly; this has Next turn that off while it changes pages.
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <DocumentHead />
      </head>
      <body>
        <ClientProvider locale="en-US">{children}</ClientProvider>
      </body>
    </html>
  )
}
