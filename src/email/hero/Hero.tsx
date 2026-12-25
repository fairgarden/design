import * as React from 'react'
import { Column, Heading, Row, Section } from 'react-email'

import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { Paragraph as EmailText } from '../../utils/email/paragraph'
import { componentNode, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, controlPx, px, radiusPx, sizePx, spaceMargin } from '../../utils/email/tokens'
import { typeLeading, typeNarrow, typePrint, typeRoles, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { Image } from '../image/Image'
import { Inline } from '../inline/Inline'

/*
 * Hero (§11.9) [D185] in email: the email's opening statement and its one
 * `h1`, as the web Hero's text column lays it out below `--lg-n-above`,
 * which an email never reaches: wayfinding → 24 → the display title → 32 →
 * the lede → 24 → the actions, then the photo figure 32 below. Gaps are the
 * web's visual gaps, measured between trimmed text boxes [D74]: no email
 * client trims, so each margin takes off the half-leading the web trims,
 * and the hero's first and last lines keep theirs.
 *
 * In print (hero.module.css) the title prints at 22 pt and the lede at
 * 12 pt; the photo prints 24 px below the text, start-aligned, grayscale,
 * framed at `--border-size-1` in `--primary12` with `--radius-2-25`, at
 * most `--fgd-print-hero-max` (60 mm) tall; a decorative photo (empty alt)
 * doesn't print; the caption prints start-aligned.
 */

/** The builds an email takes: `editorial` (type only, or the media hero with its photo) and `split`, with the photo at one side. */
export type HeroKind = 'editorial' | 'split'

interface HeroCommonProps {
  /**
   * A transactional hero: the action row stands at least
   * `--fgd-size-control-xl` (56 px) tall, the row of the page's single xl
   * pill (pass `size="xl"` to its Button). Default `false`.
   */
  transactional?: boolean
  /** Primary Radix scale for the hero's scope: the lede, the eyebrow, and the outline twin. Never defaulted; omitted, it inherits the scope. */
  primary?: PrimaryScale
  /** Secondary Radix scale for the hero's scope: the title (`--role-heading`). Never defaulted. */
  secondary?: RadixScale
  /**
   * Wayfinding above the title. Text (a string or number) is set as an
   * eyebrow: `typeEyebrow` caps in `--primary12`, authored in sentence
   * case. Any element passes through as given (an email `Text`, a `Badge`).
   */
  wayfinding?: React.ReactNode
  /** The `h1`: `typeDisplay` in `--role-heading`, about 20ch, in 2–3 lines. Real text, never on a photo. */
  title: React.ReactNode
  /** The title's `id`. */
  titleId?: string
  /** The lede: `typeLead` in `--primary12`. */
  lede?: React.ReactNode
  /**
   * The action Buttons (email `Button`s): one `solid` pill (`size="lg"`)
   * and at most its outline twin, in an email `Inline` 12 px apart. Below
   * 480 px they stack, primary first.
   */
  actions?: React.ReactNode
  /** The photo's caption: description, then "Photo: Name"; right-flush 8 px below the photo. */
  caption?: React.ReactNode
}

type HeroKindProps =
  | {
      /**
       * A (default): type only; with a `photo`, the media hero, its text
       * centered over the captioned photo (on the web, on the `night`
       * band: put it in a night `Ground` for that).
       */
      kind?: 'editorial'
      /**
       * The photo: an email `Image` (or an `<img>`) with an absolute `src`,
       * its `alt` (`''` when it only decorates: then it doesn't print) and
       * its `width` and `height` at the column's full width (552 × 368),
       * cropped to 3:2 at the source. Never text on it.
       */
      photo?: React.ReactNode
    }
  | {
      /** C: the flat text band, then the photo as its own figure below it. */
      kind: 'split'
      /** The photo, as for `editorial`. Required. */
      photo: React.ReactNode
    }

/** Props for Hero: the kind with its photo, the text parts, the actions, `transactional`, and the color axes. */
export type HeroProps = HeroCommonProps & HeroKindProps

type Width = 'wide' | 'narrow' | 'print'

/** A length at the email's two widths and in print, in px. */
type Gap = Record<Width, number>

const gap = (value: (width: Width) => number): Gap => ({ wide: value('wide'), narrow: value('narrow'), print: value('print') })

/**
 * The webfonts' line metrics, in em: the ascent and descent a browser lays a
 * line out with, and the cap height `text-box` trims to (as the email
 * SectionHeader measures them).
 */
const faceMetrics: Record<string, { ascent: number; descent: number; cap: number }> = {
  '--fgd-font-display': { ascent: 0.978, descent: 0.255, cap: 0.7 },
  '--fgd-font-ui': { ascent: 0.95, descent: 0.25, cap: 0.7 },
}

/** A role's size in px and its leading at one width: in print, its print size (pt in px) and print leading. */
function metricsAt(role: TypeRole, width: Width, read: Read): { size: number; leading: number } {
  if (width === 'print') {
    const { fontSize, lineHeight } = typePrint(role, read)
    const size = parseFloat(String(fontSize))
    return { size: (size * 4) / 3, leading: parseFloat(String(lineHeight)) / size }
  }
  return { size: typeRoles[role].size[width], leading: typeLeading(role, read) }
}

/**
 * What `text-box: trim-both cap alphabetic` takes off a part's first line
 * above its cap height and its last line below its baseline, in px, as the
 * browser lays the line out: ascent and descent rounded to the pixel, the
 * leading's top half floored.
 */
function trim(role: TypeRole, width: Width, read: Read): { top: number; bottom: number } {
  const metrics = faceMetrics[typeRoles[role].family]
  const { size, leading: lineHeight } = metricsAt(role, width, read)
  const ascent = Math.round(metrics.ascent * size)
  const descent = Math.round(metrics.descent * size)
  const leading = size * lineHeight - ascent - descent
  const above = Math.floor(leading / 2)
  return { top: above + ascent - metrics.cap * size, bottom: leading - above + descent }
}

/** `--fgd-print-hero-max`: the printed photo's greatest height. */
const printHeroMax = '60mm'

/** The photo element's attributes: an email `Image`'s props, or an `<img>`'s. */
interface PhotoAttributes {
  src?: string
  alt?: string
  width?: number | string
  height?: number | string
}

/** The first element in `node`, through fragments. */
function firstElement(node: React.ReactNode): React.ReactElement<PhotoAttributes & { children?: React.ReactNode }> | null {
  let found: React.ReactElement<PhotoAttributes & { children?: React.ReactNode }> | null = null
  React.Children.forEach(node, (child) => {
    if (found || !React.isValidElement<PhotoAttributes & { children?: React.ReactNode }>(child)) return
    found = child.type === React.Fragment ? firstElement(child.props.children) : child
  })
  return found
}

/** The photo figure: the email Image filling the column at its 3:2, the caption under it; its print frame and rules. */
function figure(scope: EmailScope, inner: EmailScope, photo: React.ReactNode, caption: React.ReactNode, above: Gap) {
  const { light, dark, print } = resolve(inner)
  const element = firstElement(photo)
  const attributes = element?.props ?? {}
  const src = attributes.src
  const alt = attributes.alt ?? ''
  const width = Number(attributes.width)
  const height = Number(attributes.height)
  // The photo through the email Image: filling the column, never past its width, with the photo frame's corners.
  // Outlook on Windows sizes a picture by its attributes alone, and a blocked one keeps only them.
  if (typeof src !== 'string' || !Number.isFinite(width) || !Number.isFinite(height)) {
    throw new Error(
      "@fairgarden/design email: Hero's photo is an email Image (or an img) with its src, width and height in px, " +
        'which Outlook on Windows sizes it by and a blocked image keeps.'
    )
  }
  const picture = <Image src={src} alt={alt} width={width} height={height} fill radius="frame" />

  // `.media`: inset max(0, --size-px-5 − --fgd-space-margin) at the sides, 8 px below 480 px; none in print,
  // where it sits 24 px below the text, kept whole, and drops when it only decorates (`img[alt='']`).
  const inset = Math.max(0, sizePx[5] - spaceMargin.narrow)
  const media = scope.styles.add({
    light: {},
    print: { breakInside: 'avoid', ...(alt === '' && src != null ? { display: 'none' } : null) },
  })
  const cell = scope.styles.add({
    light: { paddingTop: px(above.wide) },
    narrow: { paddingTop: px(above.narrow), paddingLeft: px(inset), paddingRight: px(inset) },
    print: { paddingTop: px(above.print), paddingLeft: '0', paddingRight: '0' },
  })

  // `.photo` in print: fit to the photo, framed at --border-size-1 in --primary12 with --radius-2-25, grayscale.
  const frame = (read: Read): React.CSSProperties => ({ borderColor: read('--primary12') })
  const frameClass = scope.styles.add({
    light: {},
    dark: {},
    print: {
      ...frame(print),
      display: 'inline-block',
      maxWidth: '100%',
      borderWidth: px(borderPx[1]),
      borderStyle: 'solid',
      borderRadius: px(radiusPx['2-25']),
      filter: 'grayscale(1)',
    },
  })
  // Its img at its own size, at most --fgd-print-hero-max tall.
  if (frameClass) {
    scope.styles.addRaw(
      'print',
      `${frameClass} img`,
      `.${frameClass} img{width:auto!important;max-width:100%!important;height:auto!important;max-height:${printHeroMax}!important;object-fit:contain!important}`,
      'print'
    )
  }

  // The caption: type-caption, muted, right-flush --size-px-2 below; start-aligned in print.
  const ink = (read: Read): React.CSSProperties => ({ ...typeStyle('caption', read, true), color: read('--role-muted') })
  const captionClass = scope.styles.add({
    light: { ...ink(light), textAlign: 'right' },
    dark: { ...ink(dark), textAlign: 'right' },
    print: { ...ink(print), textAlign: 'left' },
    narrow: typeNarrow('caption', light),
  })

  return (
    <Section className={media} tdClassName={cell} style={{ paddingTop: px(above.wide), textAlign: 'left' }}>
      <figure style={{ margin: 0 }}>
        <ScopeChildren scope={inner}>
          <div className={frameClass}>{picture}</div>
        </ScopeChildren>
        {caption != null ? (
          <figcaption
            className={captionClass}
            style={{ ...ink(light), margin: 0, marginTop: px(sizePx[2]), textAlign: 'right', textWrap: 'pretty', overflowWrap: 'break-word' } as React.CSSProperties}
          >
            {caption}
          </figcaption>
        ) : null}
      </figure>
    </Section>
  )
}

/**
 * The email's one hero, with its single `h1`: the opening statement of a
 * receipt, a confirmation or an appeal, in the web Hero's parts, type, inks,
 * and gaps, resolved in the hero's own scope. Place it first in the
 * email's first Section (in a `Ground` band for another preset): the
 * Section is the web hero's band and container, so the band's own padding
 * and `preset` are the Section's and the Ground's.
 *
 * - `editorial` (A): wayfinding, the display title, the lede, and the
 *   actions; with a `photo`, the media hero, its text centered over the
 *   captioned photo.
 * - `split` (C): the same text, start-aligned, over the captioned photo.
 *   The web sets them side by side from `--lg-n-above` (1024 px), wider
 *   than an email: at the email's widths both stack, as the web's do there.
 *   Below 480 px the photo is inset 8 px, as the web's is at 360 px.
 *
 * Left out, as email can't draw them: the `illustrated` (B, the sticker
 * drawing, the campaign field, and `HeroLockup`) and `technical` (D, a
 * double-ruled frame with info cells) kinds; `stacked` and `entries`
 * (straddling the band's edge, `--lg-n-above` only); the explore `rail`
 * and its trail; the night hero's shaped `edge` and the exit seam (`next`);
 * the `photoAction` and `plate` over the photo; `landing` (display-xl from
 * 1024 px only). The header element's props and `renderLink` are not
 * taken. The title's 20ch measure and the lede's 66ch hold where the
 * client supports `ch` (Outlook on Windows lets them run the column).
 */
export function Hero(props: HeroProps) {
  const { kind = 'editorial', transactional = false, primary, secondary, wayfinding, title, titleId, lede, actions, photo, caption } = props
  const scope = emailScope(props)
  const inner: EmailScope = { ...scope, chain: [...scope.chain, componentNode(scope, { primary, secondary })] }
  const { light, dark, print } = resolve(inner)

  const hasPhoto = photo != null
  // A as the media hero: with its photo the text centers.
  const centred = kind === 'editorial' && hasPhoto
  const textAlign = centred ? 'center' : 'left'
  const marginInline = centred ? 'auto' : '0'

  /** A text part in its role and ink, `above` px of space above it at each width (headings balance, paragraphs wrap pretty). */
  const textPart = (role: TypeRole, ink: string, above: Gap, extra: React.CSSProperties = {}) => {
    const paint = (read: Read): React.CSSProperties => ({ ...typeStyle(role, read), color: read(ink) })
    const narrow = { ...typeNarrow(role, light), ...(above.narrow !== above.wide ? { marginTop: px(above.narrow) } : null) }
    return {
      className: scope.styles.add({
        light: paint(light),
        dark: paint(dark),
        print: { ...paint(print), marginTop: px(above.print) },
        narrow: Object.keys(narrow).length > 0 ? narrow : undefined,
      }),
      style: {
        ...paint(light),
        margin: 0,
        marginTop: px(above.wide),
        marginBottom: 0,
        marginLeft: marginInline,
        marginRight: marginInline,
        overflowWrap: 'break-word',
        ...extra,
      } as React.CSSProperties,
    }
  }

  const none = gap(() => 0)
  const eyebrowText = typeof wayfinding === 'string' || typeof wayfinding === 'number'
  let wayfindingNode: React.ReactNode = null
  if (wayfinding != null && wayfinding !== false) {
    if (eyebrowText) {
      const part = textPart('eyebrow', '--primary12', none, { textWrap: 'pretty' } as React.CSSProperties)
      wayfindingNode = (
        <EmailText className={part.className} style={part.style}>
          {wayfinding}
        </EmailText>
      )
    } else {
      wayfindingNode = (
        <div style={{ margin: 0 }}>
          <ScopeChildren scope={inner}>{wayfinding}</ScopeChildren>
        </div>
      )
    }
  }

  // The title: --size-px-5 below the wayfinding box, to its cap height; about 20ch, balanced.
  const titleAbove = wayfindingNode != null ? gap((width) => sizePx[5] - trim('display', width, light).top) : none
  const titlePart = textPart('display', '--role-heading', titleAbove, { maxWidth: '20ch', textWrap: 'balance' } as React.CSSProperties)

  // The lede: --size-px-7 from the title's baseline to its cap height (--size-px-7-5 from 1024 px).
  const ledeAbove = gap((width) => sizePx[7] - trim('display', width, light).bottom - trim('lead', width, light).top)
  const ledePart = lede != null ? textPart('lead', '--primary12', ledeAbove, { maxWidth: '66ch', textWrap: 'pretty' } as React.CSSProperties) : null

  // The last text's baseline, which the actions and the photo are measured from.
  const lastTrim = (width: Width) => trim(lede != null ? 'lead' : 'display', width, light).bottom

  let actionsNode: React.ReactNode = null
  if (actions != null && actions !== false) {
    // --size-px-5 above the row; the buttons 12 px apart, stacked below 480 px, centered in the media hero.
    const above = gap((width) => sizePx[5] - lastTrim(width))
    const cell = scope.styles.add({
      light: { paddingTop: px(above.wide) },
      narrow: above.narrow !== above.wide ? { paddingTop: px(above.narrow) } : undefined,
      print: { paddingTop: px(above.print) },
    })
    const row = (
      <Inline stack align={centred ? 'center' : 'start'}>
        {actions}
      </Inline>
    )
    actionsNode = (
      <Section tdClassName={cell} style={{ paddingTop: px(above.wide), textAlign }}>
        <ScopeChildren scope={inner}>
          {transactional ? (
            // The transactional row: at least --fgd-size-control-xl, its pill centered in it.
            <Row>
              <Column height={controlPx.xl} valign="middle" style={{ height: px(controlPx.xl), padding: 0, verticalAlign: 'middle', textAlign }}>
                {row}
              </Column>
            </Row>
          ) : (
            row
          )}
        </ScopeChildren>
      </Section>
    )
  }

  // The photo: --size-px-7 below the text (24 px in print, where the layout is a block).
  const mediaAbove: Gap = {
    ...gap((width) => sizePx[7] - (actionsNode != null ? 0 : lastTrim(width))),
    print: sizePx[5] - (actionsNode != null ? 0 : lastTrim('print')),
  }

  // Every slot sits in the hero's scope, so a component in the title, lede or caption reads its scales.
  return (
    <Section style={{ textAlign }}>
      <ScopeChildren scope={inner}>
        {wayfindingNode}
        <Heading as="h1" id={titleId} className={titlePart.className} style={titlePart.style}>
          {title}
        </Heading>
        {ledePart != null ? (
          <EmailText className={ledePart.className} style={ledePart.style}>
            {lede}
          </EmailText>
        ) : null}
        {actionsNode}
        {hasPhoto ? figure(scope, inner, photo, caption, mediaAbove) : null}
      </ScopeChildren>
    </Section>
  )
}
