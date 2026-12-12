import * as React from 'react'
import { Html, Head, Section } from 'react-email'

import type { PrimaryScale, RadixScale } from '../../utils/scales'
import type { PageGroundPreset } from '../../utils/presets'
import { getDirection, localeTag } from '../../utils/direction'
import { expandEmail } from '../../utils/email/expand'
import { DEFAULT_FONT_ORIGIN, fontFaceCss, fontSubsets } from '../../utils/email/fonts'
import { groundEmailScope, resolve, rootEmailScope, type Appearance, type PrintMode, type Read } from '../../utils/email/scope'
import { mirrorTree } from '../../utils/email/mirror'
import { chunk } from '../../utils/email/styles'
import { trimStyles } from '../../utils/email/trim'
import { EMAIL_WIDTH } from '../../utils/email/tokens'

export type { Appearance, PrintMode }

/** Props for Email: the document, its page ground and its scales. */
export interface EmailProps {
  /**
   * The line an inbox shows after the subject, up to 200 characters: the
   * hidden preheader at the top of the body, and the first line of the
   * plain-text version, which clients such as Thunderbird read their preview
   * from. It is also the document's title unless `title` is set.
   */
  preview?: string
  /** The document's `<title>`. Default: `preview`. */
  title?: string
  /** The language of the email, a BCP 47 locale such as `fr` or `en-US`. Its numbers are written in it too. */
  lang: string
  /**
   * The direction of the email. Default: the direction `lang` is written in.
   * A right-to-left email mirrors: every component's layout, and the left
   * and right of a `style` of your own, so write `left` for the start. An
   * element with a `dir` of its own decides for all it holds: `dir="ltr"`
   * keeps a passage as written in a right-to-left email, and `dir="rtl"`
   * mirrors one in a left-to-right email. A passage in another language says
   * its `lang` too, which its type and numbers follow.
   */
  dir?: 'ltr' | 'rtl'
  /**
   * The page ground (§1.4.2) [D176]: `paper` (default), `white`, or one
   * pastel (`tide`, `meadow`, `pollen`, `apricot`, `rose`, `heather`). It
   * paints the whole email, as the page root does on the web.
   */
  ground?: PageGroundPreset
  /** Override the page ground's primary scale. */
  primary?: PrimaryScale
  /** Override the page ground's secondary scale. */
  secondary?: RadixScale
  /** Override the page ground's action scale (amber). */
  action?: RadixScale
  /**
   * `auto` (default): the email follows the reader's color scheme where the
   * client lets it, as the web follows the OS: the dark role maps under the
   * OS dark query, for Apple Mail, iOS Mail, Outlook for Mac and Outlook.com.
   * `light`: the light maps only.
   */
  appearance?: Appearance
  /**
   * Where the four webfonts are fetched from: an npm mirror laid out as
   * `<origin>/<package>@<version>/files/<file>`. Default jsDelivr
   * (`https://cdn.jsdelivr.net/npm`), which serves the Fontsource packages'
   * own files. `null` declares no webfonts, so every client reads the system
   * faces in the stacks. The extended Latin faces (ő, ł, ș …) are sent only
   * when the email's text has such a character.
   */
  fontOrigin?: string | null
  /**
   * How the email prints, from a mail client or to post as a letter:
   * `mono` (default), as the web prints, black inks and edges on white and
   * no fills, photos in gray; `color`, the light-mode colors with their
   * grounds, fills and photos in color, for a color printer. Either way it prints light, whatever the reader's
   * mode, with the print type sizes. The email carries that mode's print
   * rules only: to post a color letter of an email sent in mono, render it
   * again with `color`.
   */
  print?: PrintMode
  /** More `<head>` content: meta tags, a `<style>` of your own. */
  head?: React.ReactNode
  /**
   * The email's bands: Sections, and Grounds holding Sections. Every
   * component inside is expanded by Email, which hands it its ground scope;
   * a component of your own inside it can't use hooks (as with React Email's
   * Tailwind).
   */
  children?: React.ReactNode
}

/** The preheader's filler: whitespace that keeps an inbox preview from running on into the body (as React Email's Preview pads it). */
const PREVIEW_LENGTH = 200
const filler = '\u00A0\u200C\u200B\u200D\uFEFF'

/** Hidden in every client, Outlook on Windows included; still text, for previews read from the body. */
const preheaderStyle = {
  display: 'none',
  overflow: 'hidden',
  lineHeight: '1px',
  opacity: 0,
  maxHeight: 0,
  maxWidth: 0,
  msoHide: 'all',
} as React.CSSProperties

/**
 * The print rules every email carries (utils/print.css): the page margins,
 * headings kept with what follows, figures, rows and quotes whole, no
 * single lines at a page's edge.
 */
const printCss = [
  '@media print{@page{margin:20mm 18mm}}',
  '@media print{:root{color-scheme:light}}',
  '@media print{h1,h2,h3,h4,h5,h6{break-after:avoid;break-inside:avoid}img,svg,blockquote,tr{break-inside:avoid}p,li{orphans:3;widows:3}}',
]

/** In color, grounds and fills print. */
const printColorCss = '@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'

/** The client resets every email carries. */
const resetCss = [
  'body{margin:0;padding:0;width:100% !important;-webkit-text-size-adjust:100%;text-size-adjust:100%}',
  'table{border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt}',
  'img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic}',
].join('\n')

/**
 * Every table cell and caption in the UI face, the root's: Outlook on
 * Windows doesn't carry a face into a nested table, so the text that
 * inherits its face (utils/email/trim.ts) takes it from its cell, or from
 * the caption, which sits in the table outside its cells.
 */
function cellFontCss(fontFamily: string) {
  return `td,th,caption{font-family:${fontFamily}}`
}

/** Apple's and Outlook.com's detected links (addresses, dates) in the text's own ink: an attribute and an id selector. */
const detectedLinksCss =
  'a[x-apple-data-detectors],#MessageViewBody a{color:inherit !important;text-decoration:none !important;font-size:inherit !important;font-family:inherit !important;font-weight:inherit !important;line-height:inherit !important}'

/** The scheme the email supports. */
function schemeCss(appearance: Appearance) {
  return `:root{color-scheme:${appearance === 'auto' ? 'light dark' : 'light only'};supported-color-schemes:${appearance === 'auto' ? 'light dark' : 'light'}}`
}

/**
 * An email document in the design system: React Email's Html, Head and
 * Preview around a body painted with the page ground. Email resolves the
 * ground's roles for every component inside it, inlines their light-mode
 * styles, and writes what an inline style can't say (dark mode, hover, the
 * narrow layout) into the head. Its children are bands: Sections and
 * Grounds, each with the email's 600 px column inside.
 */
export function Email(props: EmailProps) {
  const {
    preview,
    title,
    lang,
    dir = getDirection(lang),
    ground = 'paper',
    primary,
    secondary,
    action,
    appearance = 'auto',
    print = 'mono',
    fontOrigin = DEFAULT_FONT_ORIGIN,
    head,
    children,
  } = props

  const root = rootEmailScope({ appearance, width: EMAIL_WIDTH, print, lang: localeTag(lang), dir })
  const { scope } = groundEmailScope(root, { preset: ground, kind: 'band', primary, secondary, action })
  // Expanding the children registers their rules, so the head is written after.
  const body = expandEmail(children, scope)

  const { light, dark, print: printed } = resolve(scope)
  // The page root's paint and default type (reset.css `html`): the UI face at 16 px, leading 1.5.
  const paint = (read: Read) => ({
    backgroundColor: read('--role-ground'),
    color: read('--primary12'),
  })
  const rootType = { fontFamily: light('--fgd-font-ui'), fontSize: '16px', lineHeight: '24px' }
  const ground_ = scope.styles.add({ light: paint(light), dark: paint(dark), print: paint(printed) })
  /*
    The body paints the ground past the content; the Section paints it again under the content, for the clients
    that drop the body's own background, and carries the root's ink and type (React Email's Body would put them on
    a cell no dark rule reaches). The inline values its elements inherit anyway are dropped (utils/email/trim.ts),
    which may add head rules, so the sheets are written after.
    It says the direction again: Gmail and Outlook.com drop the html element, and an email shown in a mailbox of
    the other direction would take that one's. Right to left it says so in its style too, which Orange (it drops a
    table's `dir`), GMX and WEB.DE (any `dir`) read.
  */
  const content = trimStyles(
    <Section className={ground_} dir={dir} style={{ width: '100%', ...(dir === 'rtl' ? { direction: dir } : null), ...paint(light), ...rootType }}>
      {mirrorTree(body, dir)}
    </Section>,
    scope.styles,
    rootType.fontFamily
  )
  const sheets = scope.styles.css()
  const colorScheme = appearance === 'auto' ? 'light dark' : 'light'

  return (
    <Html lang={localeTag(lang)} dir={dir}>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content={colorScheme} />
        <meta name="supported-color-schemes" content={colorScheme} />
        <meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no" />
        {title != null || preview != null ? <title>{title ?? preview}</title> : null}
        {/*
          One <style> per kind of rule, and each sheet in chunks under 8 KB: Gmail drops a whole <style>
          that is longer, or holds a selector it doesn't take (an attribute or an id), so the rest still
          reach it. The selectors Gmail may not take (:root, the detected links) each have their own.
        */}
        {fontOrigin != null
          ? chunk(fontFaceCss(fontOrigin, fontSubsets(body)).split('\n')).map((css, index) => <style key={`font-${index}`}>{css}</style>)
          : null}
        <style>{schemeCss(appearance)}</style>
        <style>{`${resetCss}\n${cellFontCss(rootType.fontFamily)}`}</style>
        <style>{detectedLinksCss}</style>
        {[
          ...sheets.base.map((css) => ['base', css]),
          ...sheets.dark.map((css) => ['dark', css]),
          ...sheets.outlook.map((css) => ['outlook', css]),
          ...chunk([...printCss, ...(print === 'color' ? [printColorCss] : []), ...sheets.print]).map((css) => ['print', css]),
        ].map(([sheet, css], index) => (
          <style key={`${sheet}-${index}`}>{css}</style>
        ))}
        {head}
      </Head>
      <body className={ground_} style={{ margin: 0, padding: 0, backgroundColor: paint(light).backgroundColor }}>
        {/*
          The preheader, first in the body: an inbox's preview line. Its words stay in the plain-text
          version, so a client that takes its preview from that part reads them first too; the filler
          after them doesn't (data-skip-in-text, React Email's own mark).
        */}
        {preview != null ? (
          <div style={preheaderStyle}>
            {preview.slice(0, PREVIEW_LENGTH)}
            <div data-skip-in-text="true" aria-hidden="true">
              {filler.repeat(Math.max(0, PREVIEW_LENGTH - preview.length))}
            </div>
          </div>
        ) : null}
        {content}
      </body>
    </Html>
  )
}
