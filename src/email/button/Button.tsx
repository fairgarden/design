import * as React from 'react'
import { Button as EmailButton, Link as EmailLink } from 'react-email'

import type { IconName } from '../../icons/paths'
import { emailScope } from '../../utils/email/expand'
import { Glyph, glyphPx } from '../../utils/email/glyph'
import { buttonPrintUrl, printOnly, urlType } from '../../utils/email/print'
import { componentNode, resolve, type Read } from '../../utils/email/scope'
import { borderPx, controlPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typePrint, typeSize, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/** Props for Button: the link, and the variant, size and color axes of the web Button. */
export interface ButtonProps {
  /** Where the button goes: every email button is a link. */
  href: string
  /** `outline` (default) is the outline twin; `solid` is the email's primary action, filled with the scope's action scale; `text` is a text button whose glyph trails (§9.2). */
  variant?: 'solid' | 'outline' | 'text'
  /** Fixed height: `sm` 32 px, `md` 40 px (default), `lg` 48 px, `xl` 56 px for the email's single transactional action. */
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Marks a destructive action (cancel a gift, unsubscribe from all): the danger (red) roles replace the action and primary inks in every variant [D192]. Default `false`. */
  destructive?: boolean
  /** Primary Radix scale, from the primary roster: the outline edge and labels. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the `solid` fill and the `text` glyph. Omitted, `solid` falls back to the scope's action scale. */
  secondary?: RadixScale
  /** One optional functional glyph (§6.10), inline tier. Inline SVG, which Gmail and Outlook on Windows drop: the label must say everything. */
  icon?: IconName
  /** Which side of the label the glyph sits on (a `text` Button's chevron trails). Default `start`. */
  iconPosition?: 'start' | 'end'
  /** The link's `target`. */
  target?: string
  /** The link's `rel`. */
  rel?: string
  /** The label: verb plus object, authored in title case [D160]. */
  children?: React.ReactNode
}

const heights = { sm: sizePx[7], md: controlPx.md, lg: sizePx[8], xl: controlPx.xl } as const
const roles: Record<NonNullable<ButtonProps['size']>, TypeRole> = { sm: 'buttonSm', md: 'button', lg: 'button', xl: 'buttonLg' }

/** The solid variant's action alias (button.module.css `.solid`, layer variants) [D133, D208]. */
const actionAlias: Record<string, string> = {
  ...Object.fromEntries(Array.from({ length: 12 }, (_, step) => [`--secondary${step + 1}`, `var(--action${step + 1})`])),
  '--secondary-contrast': 'var(--action-contrast)',
  '--secondary-hover': 'var(--action-hover)',
  '--secondary-light-mark': 'var(--action-light-mark, var(--primary12))',
}

/**
 * The Button (§9.2) as an email link: React Email's Button (its Outlook
 * padding included) for the contained builds and its Link for the text
 * button, in the same three builds, four heights, type roles, edges and
 * colors, resolved in the button's own scope [D148]. React Email's Button
 * sets its label in a span at `line-height: 120%`; the vertical padding is
 * what is left of the height, so the label sits where the web's flex
 * centring puts it.
 * Hover takes the web's hover (the lighter action fill, the soft outline
 * fill or its underline, the link-hover ink) where the client supports it.
 * Disabled and busy states have no email equivalent.
 *
 * In print (button.module.css): every email button navigates, so it prints
 * "Label (URL)", the URL cleaned (§7.6) after the web's gap; the outline
 * twin's edge drops to `--border-size-1` and the text button's label is
 * underlined, as a link prints. A dark-mode client prints it light.
 */
export function Button(props: ButtonProps) {
  const {
    href,
    variant = 'outline',
    size = 'md',
    destructive = false,
    primary,
    secondary,
    icon,
    iconPosition = 'start',
    target,
    rel,
    children,
  } = props
  const scope = emailScope(props)
  const node = componentNode(scope, {
    primary,
    secondary,
    declarations: variant === 'solid' ? { variants: actionAlias } : undefined,
  })
  const { light, dark, print } = resolve(scope, node)

  const role = roles[size]
  const fontSize = typeSize(role)
  const contained = variant !== 'text'
  const edge = contained ? borderPx[2] : 0
  // button.module.css: the glyph and the printed URL --size-px-3 from the label, --size-px-2 on a small button.
  const gap = size === 'sm' ? sizePx[2] : sizePx[3]
  const glyph = icon ? glyphPx.inline : 0
  // The line box: the label's (line-height 1), centred in the container as flex centres it.
  const line = (width: 'wide' | 'narrow') =>
    contained ? heights[size] - 2 * edge : Math.max(glyph, fontSize[width])
  const paddingInline = contained ? sizePx[5] : 0
  // In print: the label's print size (pt, in px), and the outline twin's --border-size-1 edge.
  const printSize = (parseFloat(String(typePrint(role).fontSize)) * 4) / 3
  const printEdge = variant === 'outline' ? borderPx[1] : edge
  const printPadding = (heights[size] - 2 * printEdge - 1.2 * printSize) / 2
  const printLine = contained ? 1.2 * printSize : Math.max(glyph, printSize)

  const paint = (read: Read): React.CSSProperties => {
    if (variant === 'solid') {
      return destructive
        ? { backgroundColor: read('--role-danger'), color: read('--role-danger-label'), borderColor: read('--role-danger-edge') }
        : { backgroundColor: read('--role-action'), color: read('--role-action-label'), borderColor: read('--role-action-edge') }
    }
    if (variant === 'outline') {
      return destructive
        ? { color: read('--role-danger-text'), borderColor: read('--role-danger-edge') }
        : { color: read('--primary12'), borderColor: read('--primary12') }
    }
    return { color: read(destructive ? '--role-danger-text' : '--primary12') }
  }
  const hover = (read: Read): React.CSSProperties => {
    if (variant === 'solid') {
      return { backgroundColor: read(destructive ? '--role-danger-hover' : '--role-action-hover') }
    }
    if (variant === 'outline') return { backgroundColor: read('--role-soft-hover') }
    return destructive
      ? { color: read('--role-danger-text'), textDecorationLine: 'underline', textDecorationColor: 'currentColor' }
      : {
          color: read('--role-link-hover'),
          textDecorationLine: read('--fgd-link-hover-line'),
          textDecorationColor: read('--role-accent'),
        }
  }
  // The outline Button's hover underline, where the soft hover is a line (--fgd-soft-hover-line): on the label, since
  // React Email's Button sets its content in an inline-block span the link's own decoration doesn't reach.
  const labelHover = (read: Read): React.CSSProperties => ({
    textDecorationLine: read('--fgd-soft-hover-line'),
    textDecorationColor: destructive ? 'currentColor' : read('--role-accent'),
    textDecorationThickness: px(borderPx[2]),
    textUnderlineOffset: px(sizePx[1]),
  })
  // The text Button's glyph: --role-glyph, the danger edge ink when destructive; contained glyphs take the label's ink.
  const glyphInk = (read: Read): React.CSSProperties => ({
    color: read(destructive ? '--role-danger-edge' : '--role-glyph'),
  })

  const type = (read: Read) => typeStyle(role, read)
  const narrow = typeNarrow(role, light)
  const rootClass = scope.styles.add({
    light: { ...type(light), ...paint(light) },
    dark: { ...type(dark), ...paint(dark) },
    print: {
      ...type(print),
      ...paint(print),
      ...(contained
        ? { lineHeight: 0, paddingTop: px(printPadding), paddingBottom: px(printPadding), borderWidth: px(printEdge) }
        : { lineHeight: px(printLine), textDecorationLine: 'underline' }),
    },
    hover: hover(light),
    darkHover: hover(dark),
    narrow: !narrow
      ? undefined
      : contained
        ? { fontSize: narrow.fontSize, paddingTop: px((heights[size] - 2 * edge - 1.2 * fontSize.narrow) / 2), paddingBottom: px((heights[size] - 2 * edge - 1.2 * fontSize.narrow) / 2) }
        : { ...narrow, lineHeight: px(line('narrow')) },
  })

  // Contained: padding = (height − edges − the label span's 1.2 em) / 2; the link's own line box is 0, so the span alone sets it.
  const padding = (width: 'wide' | 'narrow') => (heights[size] - 2 * edge - 1.2 * fontSize[width]) / 2
  const label = (width: 'wide' | 'narrow') => (contained ? 1.2 * fontSize[width] : line(width))
  const glyphElement = icon ? (
    <Glyph
      name={icon}
      className={scope.styles.add({
        light: variant === 'text' ? glyphInk(light) : {},
        dark: variant === 'text' ? glyphInk(dark) : undefined,
        // In print the label's line is the print size's.
        print: {
          ...(variant === 'text' ? glyphInk(print) : null),
          marginTop: px((printLine - glyph) / 2),
          marginBottom: px((printLine - glyph) / 2),
        },
        // Below 480 px a fluid label's line is shorter: the glyph's margins follow it.
        narrow:
          label('narrow') !== label('wide')
            ? { marginTop: px((label('narrow') - glyph) / 2), marginBottom: px((label('narrow') - glyph) / 2) }
            : undefined,
      })}
      style={{
        // Centred on the label's line, its margin box no taller than the line.
        verticalAlign: 'top',
        marginTop: px((label('wide') - glyph) / 2),
        marginBottom: px((label('wide') - glyph) / 2),
        ...(variant === 'text' ? glyphInk(light) : null),
        ...(iconPosition === 'end' ? { marginLeft: px(gap) } : { marginRight: px(gap) }),
      }}
    />
  ) : null
  const underlines = variant === 'outline' && [light, dark].some((read) => read('--fgd-soft-hover-line') !== 'none')
  const labelClass = underlines && rootClass ? scope.styles.addHoverWithin(rootClass, labelHover(light), labelHover(dark)) : undefined
  const content = (
    <>
      {iconPosition === 'start' ? glyphElement : null}
      {labelClass ? <span className={labelClass}>{children}</span> : children}
      {iconPosition === 'end' ? glyphElement : null}
      {/* A text button prints "Label (URL)" as a link does, the web's gap after the label; inline-block keeps the underline off it. */}
      {contained
        ? null
        : printOnly(scope, {
            display: 'inline-block',
            style: { marginLeft: px(gap), whiteSpace: 'normal', overflowWrap: 'anywhere' },
            children: `(${buttonPrintUrl(href)})`,
          })}
    </>
  )
  /*
   * A contained button prints its address on a line of its own under the
   * pill, in type-url: the pill keeps its height and width, and a long
   * address wraps on the page. (The web writes it inside the pill, which
   * grows to hold it; an email's pill can't, so it would overflow.)
   */
  const printedAddress = contained
    ? printOnly(scope, {
        display: 'block',
        as: 'span',
        style: { ...urlType(light), marginTop: px(sizePx[1]), whiteSpace: 'normal', overflowWrap: 'anywhere', textAlign: 'inherit' },
        children: `(${buttonPrintUrl(href)})`,
      })
    : null
  const common: React.CSSProperties = {
    ...type(light),
    ...paint(light),
    textAlign: 'center',
    whiteSpace: 'nowrap',
    textDecorationLine: 'none',
    textDecorationThickness: px(borderPx['1-5']),
    textUnderlineOffset: '0.15em',
  }

  if (!contained) {
    return (
      <EmailLink
        href={href}
        target={target}
        rel={rel}
        className={rootClass}
        style={{ ...common, display: 'inline-block', lineHeight: px(line('wide')) }}
      >
        {content}
      </EmailLink>
    )
  }
  // One element, so a row (Inline) or a stack takes the button and its printed address as one item; its baseline is the label's.
  return (
    <span style={{ display: 'inline-block' }}>
      <EmailButton
        href={href}
        target={target}
        rel={rel}
        className={rootClass}
        style={{
          ...common,
          boxSizing: 'border-box',
          lineHeight: 0,
          paddingTop: padding('wide'),
          paddingBottom: padding('wide'),
          paddingLeft: paddingInline,
          paddingRight: paddingInline,
          borderWidth: px(edge),
          borderStyle: 'solid',
          borderRadius: px(heights[size] / 2),
        }}
      >
        {content}
      </EmailButton>
      {printedAddress}
    </span>
  )
}
