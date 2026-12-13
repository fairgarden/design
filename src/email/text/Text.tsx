import * as React from 'react'
import { Heading } from 'react-email'

import { emailScope } from '../../utils/email/expand'
import { Paragraph as EmailText } from '../../utils/email/paragraph'
import { componentNode, resolve, type Read } from '../../utils/email/scope'
import { typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

export type { TypeRole }

type TextElement = 'p' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'span' | 'div'

/** Props for Text: the type role, the element, the ink and the scales. */
export interface TextProps {
  /**
   * The type role (§1.5.6, utils/type.module.css): `displayXl`, `display`,
   * `h2`, `itemhead`, `kicker`, `subhead`, `lead`, `quote`, `body`
   * (default), `bodyUi`, `secondaryName`, `footnote`, `buttonLg`, `button`,
   * `buttonSm`, `fieldLabel`, `label`, `eyebrow`, `caption`, `small`,
   * `data`, `readout`, `stat`, `statCompact` or `marquee`.
   */
  type?: TypeRole
  /** The element. Default: `h1` for `displayXl` and `display`, `h2` for `h2`, `h3` for `itemhead` and `kicker`, else `p`. */
  as?: TextElement
  /**
   * The ink: `ink` (`--primary12`), `heading` (`--role-heading`, the band
   * head's ink [D60]) or `muted` (`--role-muted`, one weight lighter in
   * dark scopes [D170]). Default: `heading` for `displayXl`, `display` and
   * `h2`, else `ink`.
   */
  tone?: 'ink' | 'heading' | 'muted'
  /** Text alignment. Default: the Section's. */
  align?: 'start' | 'center' | 'end'
  /** Primary Radix scale for the ink. Omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale (the heading ink). Omitted, it inherits the scope. */
  secondary?: RadixScale
  /**
   * A bold lead that opens the paragraph in its own size (`type-runin`, the
   * UI face at `--font-weight-7`), as "P.S." opens a postscript.
   */
  runIn?: React.ReactNode
  /** The text as separate lines, as an address is written: each on its own line, in place of `children`. */
  lines?: readonly React.ReactNode[]
  /** Styles after the role's (spacing, a max width). */
  style?: React.CSSProperties
  children?: React.ReactNode
}

const headingRoles: ReadonlySet<TypeRole> = new Set<TypeRole>(['displayXl', 'display', 'h2'])

function defaultElement(type: TypeRole): TextElement {
  if (type === 'displayXl' || type === 'display') return 'h1'
  if (type === 'h2') return 'h2'
  if (type === 'itemhead' || type === 'kicker') return 'h3'
  return 'p'
}

/**
 * Text in one of the system's type roles (email only; on the web the roles
 * are the classes of utils/type.module.css). Sizes follow the web at a
 * 600 px viewport, and at 360 px below the email's width, and at the role's
 * print size (pt) in print. No margins: space text with Section, Stack or
 * `style`.
 */
export function Text(props: TextProps) {
  const { type = 'body', as, tone, align, primary, secondary, runIn, lines, style } = props
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope, componentNode(scope, { primary, secondary }))
  const ink = tone ?? (headingRoles.has(type) ? 'heading' : 'ink')
  const muted = ink === 'muted'
  const paint = (read: Read): React.CSSProperties => ({
    ...typeStyle(type, read, muted),
    color: read(ink === 'heading' ? '--role-heading' : muted ? '--role-muted' : '--primary12'),
  })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: typeNarrow(type, light), print: paint(print) })
  const element = as ?? defaultElement(type)
  // type-runin: the UI face at --font-weight-7, in the paragraph's size and ink.
  const lead = runIn != null ? <span style={{ fontFamily: light('--fgd-font-ui'), fontWeight: 700 }}>{runIn} </span> : null
  const body = lines ? lines.map((line, index) => <React.Fragment key={index}>{index > 0 ? <br /> : null}{line}</React.Fragment>) : props.children
  const children = (
    <>
      {lead}
      {body}
    </>
  )
  const textAlign = align === 'center' ? 'center' : align === 'end' ? 'right' : undefined
  // React Email's Text (14/24 px, 16 px margins) and Heading, every default overridden.
  // reset.css: headings balance their lines, paragraphs avoid a lone last word, long words break.
  const wrap: React.CSSProperties = { textWrap: element === 'p' ? 'pretty' : /^h\d$/.test(element) ? 'balance' : undefined, overflowWrap: 'break-word' }
  const inline: React.CSSProperties = { margin: 0, ...wrap, ...paint(light), ...(textAlign ? { textAlign } : null), ...style }

  if (element === 'p') {
    return (
      <EmailText className={className} style={{ marginTop: 0, marginBottom: 0, ...inline }}>
        {children}
      </EmailText>
    )
  }
  if (element === 'span' || element === 'div') {
    const Element = element
    return (
      <Element className={className} style={inline}>
        {children}
      </Element>
    )
  }
  return (
    <Heading as={element} className={className} style={inline}>
      {children}
    </Heading>
  )
}
