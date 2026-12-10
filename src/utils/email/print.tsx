/*
 * What a printed email shows that the screen doesn't, as the web's modules
 * print (each module's `@layer print`): a link's URL after its text, a
 * button's after its label, the footer's imprint. An email client can't
 * print generated content (`::after`, `attr()`), so these are elements of
 * their own, hidden on screen and shown by a print rule.
 */
import * as React from 'react'

import { cleanUrl } from '../printUrl'
import type { EmailScope, Read } from './scope'
import type { Style } from './styles'

/**
 * The URL a button prints after its label, "Label (URL)" (§7.6,
 * button.module.css): cleaned as §7.6 cleans it (no protocol, `www.`,
 * tracking parameters or trailing slash), or as written where it isn't a
 * web address (a `mailto:`).
 */
export function buttonPrintUrl(href: string): string {
  return cleanUrl(href) ?? href
}

/**
 * The URL a link prints after its text, "(URL)" (§7.6.1, utils/printUrl.ts),
 * cleaned, at any length: the web prints only URLs of up to 30 characters
 * and sends longer ones to a lettered link note the page collects, which an
 * email has no place for, and a printed email may be posted as a letter,
 * whose reader can only type the link in. None where the link isn't to a web
 * address (`mailto:`, `tel:`: the text is the address) or its text is the
 * URL itself.
 */
export function linkPrintUrl(href: string, children: React.ReactNode): string | null {
  const cleaned = cleanUrl(href)
  if (cleaned === null) return null
  // A bare URL prints once, as itself.
  if (typeof children === 'string') {
    const text = children.trim()
    if (cleanUrl(/^https?:\/\//i.test(text) ? text : `https://${text}`) === cleaned) return null
  }
  return cleaned
}

/**
 * `type-url` (utils/type.module.css), a print-only role: the mono face at
 * `--fgd-font-size-url` (8 pt), leading 1.25, breaking anywhere, even in a
 * row that doesn't wrap (a long URL prints whole). Its case is the URL's
 * own, even inside caps: a URL's path is case-sensitive.
 */
export function urlType(read: Read): React.CSSProperties {
  return {
    fontFamily: read('--fgd-font-mono'),
    fontWeight: 400,
    fontSize: '8pt',
    lineHeight: '10pt',
    letterSpacing: '0',
    textTransform: 'none',
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
  }
}

/**
 * Outlook on Windows' own `mso-hide`, which a table inside a hidden element
 * needs on itself and on its cells, as Outlook shows them otherwise.
 */
export const outlookHidden = { msoHide: 'all' } as React.CSSProperties

/** Hidden on screen in every client: `display: none`, and Outlook on Windows' `mso-hide`. */
const screenHidden = { display: 'none', ...outlookHidden } as React.CSSProperties

/**
 * A part only print shows: hidden on screen by its inline style, shown in
 * print as `display` by its print rule, with `print`'s other values. Marked
 * `data-skip-in-text` (React Email's mark), so the plain-text version, which
 * reads as the screen does, leaves it out. A table inside takes
 * `outlookHidden` on its own parts.
 */
export function printOnly(
  scope: EmailScope,
  part: {
    display: 'inline' | 'inline-block' | 'block'
    as?: 'span' | 'div'
    /** Its style in print, as an inline style (what it shows with). */
    style?: Style
    /** Print values a client must take from the print rule, beside `display`. */
    print?: Style
    children?: React.ReactNode
  }
): React.ReactElement {
  const Element = part.as ?? 'span'
  const className = scope.styles.add({ light: { display: 'none' }, print: { ...part.print, display: part.display } })
  return (
    <Element className={className} data-skip-in-text="true" style={{ ...part.style, ...screenHidden }}>
      {part.children}
    </Element>
  )
}
