import * as React from 'react'
import { Link as EmailLink } from 'react-email'

import { emailScope } from '../../utils/email/expand'
import { Glyph, glyphPx } from '../../utils/email/glyph'
import { phoneNumber } from '../../utils/email/phoneNumber'
import { linkPrintUrl, printOnly, urlType } from '../../utils/email/print'
import { componentNode, resolve, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typePrint, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/** Props for Link: the anchor, the kind, the external mark and the color axes of the web Link. */
export interface LinkProps {
  href: string
  /**
   * Which build: `inline` (default) underlines in running text; `standalone`
   * is the caps module link with a trailing ›; `nav` has no rest underline
   * (footer and utility links) (§9.3).
   */
  kind?: 'inline' | 'standalone' | 'nav'
  /** Adds the arrow-open mark after the text. Default `false`. */
  external?: boolean
  /**
   * The mark's accessible name, in the email's language, e.g. "(external
   * site)". Without it the mark is decoration. Email has no visually hidden
   * text (Gmail and Outlook on Windows show it), so the name is the mark's
   * own, read where the mark is drawn.
   */
  externalLabel?: string
  /** With `kind="nav"`: a list link (footer lists), whose hover is `--role-link-hover` color only. Default `false`. */
  list?: boolean
  /** Rests in `--role-muted` instead of `--primary12`. Default `false`. */
  muted?: boolean
  /** Primary Radix scale: the link text. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the accent underline. Never defaulted; omitted, it inherits the scope. */
  secondary?: RadixScale
  target?: string
  rel?: string
  children?: React.ReactNode
}

/** Word joiner: keeps a trailing mark on the last word's line without an underlined gap. */
const JOIN = '⁠'

/** The external mark (link.module.css `.arrow`): a long shaft with an arrow-open head, stroked in the text ink, pointing back in right-to-left text. */
function ArrowOpenMark(props: { className?: string; color: string; label?: string }) {
  const { className, color, label } = props
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 16 16"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' as const })}
      focusable="false"
      className={className}
      style={{ display: 'inline-block', width: 16, height: 16, marginLeft: '0.25em', verticalAlign: '-0.125em', color }}
    >
      <path
        d="M3.5 12.5 12.5 3.5M6.7 5.05 12.5 3.5 10.95 9.3"
        transform={emailScope(props).dir === 'rtl' ? 'matrix(-1 0 0 1 16 0)' : undefined}
        fill="none"
        stroke="currentColor"
        strokeWidth={borderPx['1-25']}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * The Link (§9.3) in email: React Email's Link in the same builds. `inline` takes
 * the surrounding type and the `--role-accent` underline; `standalone` the
 * caps label with its › ; `nav` no rest underline. Hover takes the web's
 * hover inks and underlines where the client supports it.
 *
 * In print (link.module.css): `inline` and `standalone` print their URL in
 * parentheses after the text (§7.6.1), cleaned, in `type-url`. Unlike the
 * web, which prints only URLs of up to 30 characters and leaves longer ones
 * to the page's link notes, the email prints its URL whatever its length:
 * an email collects no notes, and a printed email may be posted as a
 * letter. The standalone and nav links drop their 44 px rows to their
 * lines, and a dark-mode client prints them light.
 */
export function Link(props: LinkProps) {
  const { href, kind = 'inline', external = false, externalLabel, list = false, muted = false, primary, secondary, target, rel, children } = props
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope, componentNode(scope, { primary, secondary }))

  const ink = (read: Read): React.CSSProperties => ({
    color: read(muted ? '--role-muted' : '--primary12'),
    textDecorationColor: read('--role-accent'),
  })
  const hover = (read: Read): React.CSSProperties => {
    if (kind === 'inline') return { color: read('--role-link-hover'), textDecorationThickness: px(borderPx[2]) }
    if (kind === 'standalone') return { color: read('--role-link-hover') }
    if (list || muted) {
      return {
        color: read('--role-link-hover'),
        textDecorationLine: read('--fgd-link-hover-line'),
        textDecorationThickness: px(borderPx['1-5']),
        textUnderlineOffset: '0.15em',
      }
    }
    return {
      textDecorationLine: 'underline',
      textDecorationThickness: px(borderPx[2]),
      textUnderlineOffset: px(sizePx[1]),
    }
  }
  const label = kind === 'standalone' ? (read: Read) => typeStyle('label', read) : () => ({})
  // In print the 44 px rows are gone (`min-block-size: auto`): the standalone label's own line, the nav link's text's.
  const printLine = typePrint('label').lineHeight as string
  const className = scope.styles.add({
    light: { ...label(light), ...ink(light) },
    dark: { ...label(dark), ...ink(dark) },
    print: {
      ...label(print),
      ...ink(print),
      ...(kind === 'standalone' ? { lineHeight: printLine } : kind === 'nav' ? { lineHeight: 'inherit' } : null),
    },
    hover: hover(light),
    darkHover: hover(dark),
    narrow: kind === 'standalone' ? typeNarrow('label', light) : undefined,
  })

  const arrowInk = (read: Read) => ({ color: read('--primary12') })
  // "(URL)" in print, `type-url`, a quarter em after the text; inline-block keeps the underline off it.
  const url = kind === 'nav' ? null : linkPrintUrl(href, children)
  const printedUrl =
    url === null ? null : printOnly(scope, { display: 'inline-block', style: { ...urlType(light), marginLeft: '0.25em' }, children: `(${url})` })
  const text = href.startsWith('tel:') ? phoneNumber(children, scope) : children
  const trailing = (
    <>
      {external ? (
        <>
          {JOIN}
          <ArrowOpenMark
            className={scope.styles.add({ light: arrowInk(light), dark: arrowInk(dark), print: arrowInk(print) })}
            color={arrowInk(light).color}
            label={externalLabel}
          />
        </>
      ) : null}
      {printedUrl}
    </>
  )

  const base: React.CSSProperties = {
    ...label(light),
    ...ink(light),
    textDecorationLine: kind === 'inline' ? 'underline' : 'none',
    textDecorationThickness: px(borderPx['1-5']),
    textUnderlineOffset: kind === 'nav' && !list && !muted ? px(sizePx[1]) : '0.15em',
    textDecorationSkipInk: 'none',
  }

  if (kind === 'standalone') {
    // 44 px tall: the label's line box centred in it, as the flex row centres it; the › after a 12 px gap.
    const glyphInk = (read: Read) => ({ color: read('--role-glyph') })
    return (
      <EmailLink
        href={href}
        target={target}
        rel={rel}
        className={className}
        style={{ ...base, display: 'inline-block', lineHeight: '44px', whiteSpace: 'nowrap', textDecorationLine: 'none' }}
      >
        <span
          style={{
            textDecorationLine: 'underline',
            textDecorationColor: base.textDecorationColor,
            textDecorationThickness: base.textDecorationThickness,
            textUnderlineOffset: '0.15em',
            textDecorationSkipInk: 'none',
          }}
          className={scope.styles.add({
            light: { textDecorationColor: ink(light).textDecorationColor },
            dark: { textDecorationColor: ink(dark).textDecorationColor },
            print: { textDecorationColor: ink(print).textDecorationColor },
          })}
        >
          {text}
          {trailing}
        </span>
        <Glyph
          name="chevron_right"
          className={scope.styles.add({
            light: glyphInk(light),
            dark: glyphInk(dark),
            // Centred on the print line.
            print: { ...glyphInk(print), marginTop: `calc((${printLine} - ${px(glyphPx.inline)}) / 2)` },
          })}
          style={{ ...glyphInk(light), marginLeft: px(sizePx['2-5']), verticalAlign: 'top', marginTop: px((44 - glyphPx.inline) / 2) }}
        />
      </EmailLink>
    )
  }

  // React Email's Link, its blue and its bare text overridden.
  return (
    <EmailLink
      href={href}
      target={target}
      rel={rel}
      className={className}
      style={kind === 'nav' ? { ...base, display: 'inline-block', lineHeight: '44px' } : base}
    >
      {text}
      {trailing}
    </EmailLink>
  )
}
