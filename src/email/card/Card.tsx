import * as React from 'react'
import { Column, Heading, Img, Link as EmailLink, Row, Section } from 'react-email'

import { emailScope, expandItems, ScopeChildren } from '../../utils/email/expand'
import { altText } from '../../utils/email/image'
import { Paragraph as EmailText } from '../../utils/email/paragraph'
import { linkPrintUrl, printOnly, urlType } from '../../utils/email/print'
import { componentNode, groundEmailScope, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, radiusPx, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import { isPageGroundPreset } from '../../utils/presets'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/*
 * Card (§12.2) in email: the web Card's kinds, face, edges and rhythm as
 * tables. The Card lays out its parts (each a row, the leading CardMedia
 * flush, the footer last) and hands them the face scope; the parts read the
 * card's kind and state from it, since email components have no context.
 *
 * Geometry restates card.module.css at the email's two viewports (600 px
 * and 360 px), where the viewport fallbacks apply: face padding
 * --size-px-3 (faced) and --size-px-4 (block), below --md-n-above; the
 * lead card stacks, below --lg-n-above.
 *
 * In print (card.module.css and the remap) faces print white with their
 * edges black, the entry card's image grayscale, and the title link its URL.
 * With images off, a photo keeps its frame and shows its alt text in it.
 */

type CardKind = 'editorial' | 'block' | 'entry'

/** A type role's style, its line height on the layout unit (type.ts). */
function roleStyle(role: TypeRole, read: Read, muted = false): React.CSSProperties {
  return typeStyle(role, read, muted)
}

/** A type role's narrow size, its line height on the layout unit (type.ts). */
function roleNarrow(role: TypeRole, read: Read): React.CSSProperties | undefined {
  return typeNarrow(role, read)
}

/** reset.css: headings balance their lines, paragraphs avoid a lone last word; long words break. */
const balanced = { textWrap: 'balance', overflowWrap: 'break-word' } as React.CSSProperties
const pretty = { textWrap: 'pretty', overflowWrap: 'break-word' } as React.CSSProperties

interface CardState {
  kind: CardKind
  disabled: boolean
}

/** The card each part sits in, by the chain of the scope the Card hands its parts. */
const cards = new WeakMap<EmailScope['chain'], CardState>()

type CardKindProps =
  | {
      /** Editorial (default): open (bare) by default per §12.2; `faced` adds the face and edge. */
      kind?: 'editorial'
      /**
       * Adds the face (a nested `white` Ground on a page ground, a `paper`
       * light island inside a field or the night band) and its
       * `--role-edge` edge. Editorial only. Default `false`: the open card
       * (§12.2).
       */
      faced?: boolean
      /**
       * The single lead card of a grid. On the web it turns horizontal from
       * a 944 px `card-grid` (viewport fallback 1024 px) and stacks below;
       * an email never reaches that width, so the lead card stacks as any
       * card does. Editorial only. Default `false`.
       */
      lead?: boolean
    }
  | {
      /** Block edge: featured cards only, one card family per email on 1–3 cards [D174]. */
      kind: 'block'
      /** Not available on block cards, which always draw their block edge. */
      faced?: never
      /** Not available on block cards. */
      lead?: never
    }
  | {
      /**
       * Entry [D185]: compact and horizontal, a `white` face (a light
       * island on the night band) with a static `--border-size-2`
       * `--primary12` edge. A leading `CardMedia` is the 120 px square
       * image, flush to the start edge; then a `CardKicker` (the category)
       * and a `CardTitle` with its link.
       */
      kind: 'entry'
      /** Not available on entry cards, which are always faced. */
      faced?: never
      /** Not available on entry cards. */
      lead?: never
    }

/** Props for Card: the kind, face, state and color axes of the web Card. */
export type CardProps = {
  /**
   * Primary Radix scale for the card and its face: text, rules and edges.
   * Never defaulted; omitted, it inherits the scope [D133].
   */
  primary?: PrimaryScale
  /**
   * Secondary Radix scale for the card and its face: the accents, such as
   * the title link's hover underline. Never defaulted; omitted, it inherits
   * the scope.
   */
  secondary?: RadixScale
  /**
   * Unavailable (a sold-out event, a closed appeal): body in `--role-muted`,
   * a `line-dotted-fine` edge, the footer removed; the photo is untouched
   * and nothing fades [D16]. As on the web, the title link keeps its own
   * `--primary12`; a title without a link turns `--role-muted`. Say why in
   * words. Default `false`.
   */
  disabled?: boolean
  /** The parts, in order: `CardMedia`, `CardKicker`, `CardTitle`, `CardMeta`, `CardBody`, `CardFooter`; plain children are fine. */
  children?: React.ReactNode
} & CardKindProps

/** Fragments flattened and empty children dropped, as a flex box sees its items. */
function flatten(children: React.ReactNode): React.ReactNode[] {
  const items: React.ReactNode[] = []
  React.Children.forEach(children, (child) => {
    if (child == null || typeof child === 'boolean' || child === '') return
    if (React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment) {
      items.push(...flatten(child.props.children))
    } else {
      items.push(child)
    }
  })
  return items
}

function isPart(child: React.ReactNode, part: React.ElementType): child is React.ReactElement<{ children?: React.ReactNode }> {
  return React.isValidElement(child) && child.type === part
}

/** `--ratio-photo` and `--ratio-widescreen` (tokens.css, Open Props). */
const ratio = { photo: '3 / 2', widescreen: '16 / 9' } as const

/** `--size-px-11`: the entry card's square image [D185]. */
const entryMedia = sizePx[11]

/** `--fgd-dot-fine` (tokens.css): the unavailable card's dotted edge [D16]. */
const dotFine = 1

/** A part's inline style and its class (its dark and print values). */
interface Painted {
  className: string | undefined
  style: React.CSSProperties
}

/** A photo's alt text, shown in its frame where images are blocked, read in `scope`; `print` adds to its print values. */
function altPart(scope: EmailScope, print?: React.CSSProperties): Painted {
  const readers = resolve(scope)
  return {
    className: scope.styles.add({ light: altText(readers.light), dark: altText(readers.dark), print: { ...altText(readers.print), ...print } }),
    style: altText(readers.light),
  }
}

/**
 * The `img` (or React Email `Img`) inside a CardMedia, as an `Img` filling
 * its frame, cropped (`.media > *`). Its own `width` and `height` stay for
 * Outlook on Windows, which reads no CSS sizes, and for clients that block
 * images, where the frame holds its place and `alt` shows in it.
 */
function image(children: React.ReactNode, style: React.CSSProperties, alt: Painted, size?: number): React.ReactNode {
  const element = flatten(children).find((child) => React.isValidElement(child))
  if (!React.isValidElement<React.ImgHTMLAttributes<HTMLImageElement>>(element)) return children
  const { src, alt: text, width, height, style: own, title } = element.props
  // Outlook on Windows sizes a picture by its attributes alone, and a blocked one keeps only them.
  if (typeof src !== 'string' || (size == null && !(Number.isFinite(Number(width)) && Number.isFinite(Number(height))))) {
    throw new Error(
      '@fairgarden/design email: CardMedia takes an email Image (or an img) with its src, width and height in px, ' +
        'which Outlook on Windows sizes it by and a blocked image keeps.'
    )
  }
  return (
    <Img
      src={src}
      alt={text ?? ''}
      width={size ?? width}
      height={size ?? height}
      title={title}
      className={alt.className}
      style={{ objectFit: 'cover', ...alt.style, ...style, ...own }}
    />
  )
}

/**
 * The media frame (`.media`): the ratio and the radius, the photo filling
 * it, as the web's figure does. The figure is a flex item, whose automatic
 * minimum height opens it to a photo taller than its ratio; the flex column
 * here does the same. Clients without `aspect-ratio` show the photo's own
 * ratio, so crop it at the source.
 */
function media(children: React.ReactNode, aspectRatio: string, borderRadius: string, alt: Painted): React.ReactNode {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ aspectRatio, borderRadius }}>
        {image(children, { display: 'block', width: '100%', height: '100%', borderRadius }, alt)}
      </div>
    </div>
  )
}

/** A layout row: its paddings, and the part in it. */
interface Slot {
  node: React.ReactNode
  top: number
  side: number
  bottom: number
}

/**
 * The Card (§12.2) in email: a self-contained item among peers, in the web
 * Card's kinds, face, edges, rhythm and inks, resolved in the card's own
 * scope [D148, D178]. `CardTitleLink` is its one link.
 *
 * What email can't do: the title link's hit area doesn't stretch over the
 * card (only the title is a link, and only it takes the hover); no focus
 * ring or pressed edge; no `CardChoice` (an option card's control). Cards in
 * a Columns row keep their own heights, so their footers don't align; the
 * footer row doesn't wrap, and stacks only below 480 px (on the web it
 * stacks in any card narrower than 360 px). The entry card's image stays
 * square where the web stretches it down a taller text column, and the
 * compact entry card (narrower than 288 px) has no email equivalent. The
 * web's `render` (the element) and `--card-frame` hook are not taken.
 */
export function Card(props: CardProps) {
  const { kind = 'editorial', faced, disabled = false, primary, secondary, children } = props
  const scope = emailScope(props)
  // The article: the card's scope attributes and scales, then its face Ground.
  const article: EmailScope = { ...scope, chain: [...scope.chain, componentNode(scope, { primary, secondary })] }
  const isFaced = kind === 'editorial' && faced === true
  const hasFace = isFaced || kind !== 'editorial'
  // Faces are white on a page ground; inside a field or the night band an
  // editorial face is a paper light island (block and entry stay white) [D179, D185].
  const facePreset = kind === 'editorial' && !isPageGroundPreset(scope.value.ground) ? 'paper' : 'white'
  const face = hasFace ? groundEmailScope(article, { preset: facePreset, kind: 'face', primary, secondary }).scope : article
  cards.set(face.chain, { kind, disabled })
  const { light, dark, print } = resolve(face)

  // The face: the Ground's fill and its edge, in --role-edge (faced), --primary12 (block, entry) [D178, D210],
  // or dotted in --role-disabled-edge [D16]. A bare card's face paints nothing but the ink.
  const edgeRole = disabled ? '--role-disabled-edge' : isFaced ? '--role-edge' : '--primary12'
  const paint = (read: Read): React.CSSProperties =>
    hasFace
      ? { backgroundColor: read('--role-ground'), color: read('--primary12'), borderColor: read(edgeRole) }
      : { color: read('--primary12') }
  // In print each card is kept whole on a page.
  const faceClass = scope.styles.add({ light: paint(light), dark: paint(dark), print: { ...paint(print), breakInside: 'avoid' } })

  const items = flatten(children).filter((child) => !(disabled && isPart(child, CardFooter)))

  // The entry card: the square image flush to the start edge, the text column beside it.
  if (kind === 'entry') {
    const photos = items.filter((child) => isPart(child, CardMedia))
    const text = items.filter((child) => !isPart(child, CardMedia))
    // A static --border-size-2 edge, dotted when disabled; the face clips the image to its inner curve.
    const edge = borderPx[2]
    const inner = radiusPx['2-25'] - edge
    // The square prints grayscale in its frame (card.module.css).
    const photo = photos[0]
      ? image(
          photos[0].props.children,
          { display: 'block', width: px(entryMedia), height: px(entryMedia), borderRadius: `${px(inner)} 0 0 ${px(inner)}` },
          altPart(face, { filter: 'grayscale(1)' }),
          entryMedia
        )
      : null
    return (
      <Section
        className={faceClass}
        style={{
          ...paint(light),
          width: '100%',
          borderCollapse: 'separate',
          borderWidth: px(edge),
          borderStyle: disabled ? 'dotted' : 'solid',
          borderRadius: px(radiusPx['2-25']),
          padding: 0,
        }}
      >
        <ScopeChildren scope={face}>
          <Row>
            {photo ? (
              <Column width={entryMedia} style={{ width: px(entryMedia), padding: 0, verticalAlign: 'top' }}>
                {photo}
              </Column>
            ) : null}
            {/* category → --size-px-2 → title, centred beside the image, --size-px-3 in. */}
            <Column width="100%" style={{ width: '100%', padding: px(sizePx[3]), verticalAlign: 'middle' }}>
              {text.map((child, index) => (
                <Section key={index} style={{ paddingTop: index > 0 ? px(sizePx[2]) : 0 }}>
                  {child}
                </Section>
              ))}
            </Column>
          </Row>
        </ScopeChildren>
      </Section>
    )
  }

  // Editorial: media → 16 → title → 12 → body → 24 → action, padding --size-px-3 when faced.
  // Block: centred; padding --size-px-4; photo inset --size-px-2 → 12 → title → 16 → … → action → 12 → edge.
  const block = kind === 'block'
  const pad = block ? sizePx[4] : isFaced ? sizePx[3] : 0
  const gap = block ? sizePx[3] : sizePx['2-5']
  const mediaAfter = block ? sizePx['2-5'] - sizePx[3] : sizePx[3] - sizePx['2-5']
  const actionBefore = block ? 0 : sizePx[5] - sizePx['2-5']
  const slots: Slot[] = []
  items.forEach((child, index) => {
    const previous = items[index - 1]
    const top = index === 0 ? pad : gap + (isPart(previous, CardMedia) ? mediaAfter : 0)
    if (isPart(child, CardMedia)) {
      const leading = index === 0 && (isFaced || block)
      const inset = block ? sizePx[2] : 0
      // Flush in a faced card: the top corners follow the frame's inner curve (its edge is 1 px, dotted
      // or not). Block: the nested radius [D40].
      const inner = px(radiusPx['2-25'] - borderPx[1])
      const radius = block ? px(radiusPx['3-25'] - sizePx[2]) : leading ? `${inner} ${inner} 0 0` : px(radiusPx['2-25'])
      slots.push({
        node: media(child.props.children, block ? ratio.widescreen : ratio.photo, radius, altPart(face)),
        top: leading ? inset : top,
        side: leading ? inset : pad,
        bottom: pad,
      })
      return
    }
    const footer = isPart(child, CardFooter)
    slots.push({
      node: child,
      top: top + (footer ? actionBefore : 0),
      side: pad,
      // The block card's action sits --size-px-2-5 above the edge.
      bottom: footer && block ? sizePx['2-5'] : pad,
    })
  })

  // Faced: --border-size-1. Block: --border-size-2-25 top and start, --border-size-3-5 bottom and end.
  // Unavailable: --fgd-dot-fine all round.
  const borderWidth = disabled
    ? px(dotFine)
    : block
      ? `${px(borderPx['2-25'])} ${px(borderPx['3-5'])} ${px(borderPx['3-5'])} ${px(borderPx['2-25'])}`
      : px(borderPx[1])
  const textAlign = block ? 'center' : 'left'

  return (
    <Section
      className={faceClass}
      style={{
        ...paint(light),
        width: '100%',
        borderCollapse: 'separate',
        ...(hasFace
          ? {
              borderWidth,
              borderStyle: disabled ? 'dotted' : 'solid',
              borderRadius: px(block ? radiusPx['3-25'] : radiusPx['2-25']),
            }
          : null),
        textAlign,
        padding: 0,
      }}
    >
      <ScopeChildren scope={face}>
        {slots.map((slot, index) => (
          <Section
            key={index}
            style={{
              paddingTop: px(slot.top),
              paddingRight: px(slot.side),
              paddingBottom: index === slots.length - 1 ? px(slot.bottom) : 0,
              paddingLeft: px(slot.side),
              textAlign,
            }}
          >
            {slot.node}
          </Section>
        ))}
      </ScopeChildren>
    </Section>
  )
}

/** Props for CardMedia: the photo. */
export interface CardMediaProps {
  /**
   * One `img` (or React Email `Img`) with an absolute `src`, `alt` (empty
   * when the title says it all) and its `width` and `height` in the email,
   * which Outlook on Windows reads: 552 × 368 for a bare card across the
   * 600 px column. Cropped to 3:2 (16:9 in a block card, square in an
   * entry card) where the client supports it; crop it at the source too.
   */
  children?: React.ReactNode
}

/**
 * Photo or drawing: an email `Image` (or an `<img>`), whose `src`, `alt`,
 * `width` and `height` the card frames. Flush when first in a faced card; inset in a block
 * card; the square at the start edge of an entry card. The web's `figure`
 * is not kept: the Card lays the photo out as a row of its own.
 */
export function CardMedia(props: CardMediaProps) {
  // Only reached outside a Card's own rows (inside a component of your own): the bare card's media.
  return media(props.children, ratio.photo, px(radiusPx['2-25']), altPart(emailScope(props)))
}

/** Props for CardKicker: the category. */
export interface CardKickerProps {
  children?: React.ReactNode
}

/** The kicker above the title (§12.2 part `kicker`): a category in `type-label` caps in `--primary12`. */
export function CardKicker(props: CardKickerProps) {
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope)
  const paint = (read: Read): React.CSSProperties => ({ ...roleStyle('label', read), color: read('--primary12') })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow('label', light), print: paint(print) })
  return (
    <EmailText className={className} style={{ ...paint(light), ...pretty, margin: 0 }}>
      {props.children}
    </EmailText>
  )
}

type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

/** Props for CardTitle: the heading's element and its content. */
export interface CardTitleProps {
  /** The element instead of the `<h3>`: `h2` to fit the outline, or `p`. */
  as?: HeadingTag | 'p'
  /** The web's way to name the element (`<h2 />`); only its tag is used. Prefer `as`. */
  render?: React.ReactElement
  children?: React.ReactNode
}

/** `type-itemhead` in `--primary12` (`--role-muted` on a disabled card). Renders `<h3>`; pass `as="h2"` to fit the outline. */
export function CardTitle(props: CardTitleProps) {
  const { as, render, children } = props
  const scope = emailScope(props)
  const muted = cards.get(scope.chain)?.disabled === true
  const { light, dark, print } = resolve(scope)
  const paint = (read: Read): React.CSSProperties => ({
    ...roleStyle('itemhead', read),
    color: read(muted ? '--role-muted' : '--primary12'),
  })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow('itemhead', light), print: paint(print) })
  const tag = as ?? (typeof render?.type === 'string' ? render.type : 'h3')
  const style = { ...paint(light), margin: 0 }
  if (tag === 'p') {
    return (
      <EmailText className={className} style={{ ...style, ...pretty }}>
        {children}
      </EmailText>
    )
  }
  return (
    <Heading as={(/^h[1-6]$/.test(tag) ? tag : 'h3') as HeadingTag} className={className} style={{ ...style, ...balanced }}>
      {children}
    </Heading>
  )
}

/** Props for CardTitleLink: the anchor and the color axes of the web title Link. */
export interface CardTitleLinkProps {
  href: string
  /** Primary Radix scale: the title ink. Never defaulted; omitted, it inherits the card [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the hover underline. Never defaulted; omitted, it inherits the card. */
  secondary?: RadixScale
  /** The link's `target`. Default `_blank` (React Email's). */
  target?: string
  rel?: string
  children?: React.ReactNode
}

/**
 * The card's one link, inside `CardTitle`: a §9.3 title Link [D157]. No
 * rest underline; hover takes `--role-link-hover`, and the `--role-accent`
 * underline where that ink is `--primary12` (`--fgd-link-hover-line`),
 * where the client supports hover. Its hit area is the title only. In
 * print it is followed by its URL, as the email Link's is.
 */
export function CardTitleLink(props: CardTitleLinkProps) {
  const { href, primary, secondary, target, rel, children } = props
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope, componentNode(scope, { primary, secondary }))
  const ink = (read: Read): React.CSSProperties => ({ color: read('--primary12'), textDecorationColor: read('--role-accent') })
  const hover = (read: Read): React.CSSProperties => ({
    color: read('--role-link-hover'),
    textDecorationLine: read('--fgd-link-hover-line'),
    textDecorationColor: read('--role-accent'),
  })
  const className = scope.styles.add({ light: ink(light), dark: ink(dark), print: ink(print), hover: hover(light), darkHover: hover(dark) })
  // The title link prints its URL after it (link.module.css), as the email Link does.
  const url = linkPrintUrl(href, children)
  return (
    <EmailLink
      href={href}
      target={target}
      rel={rel}
      className={className}
      style={{
        ...ink(light),
        textDecorationLine: 'none',
        textDecorationThickness: px(borderPx['1-5']),
        textUnderlineOffset: '0.1em',
        textDecorationSkipInk: 'none',
      }}
    >
      {children}
      {url === null ? null : printOnly(scope, { display: 'inline-block', style: { ...urlType(light), marginLeft: '0.25em' }, children: `(${url})` })}
    </EmailLink>
  )
}

/** Props for CardMeta: the date, format and place. */
export interface CardMetaProps {
  children?: React.ReactNode
}

/** Date, format, place joined by "·": `type-caption` in `--role-muted`, one weight lighter in dark scopes [D170]. */
export function CardMeta(props: CardMetaProps) {
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope)
  const paint = (read: Read): React.CSSProperties => ({ ...roleStyle('caption', read, true), color: read('--role-muted') })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow('caption', light), print: paint(print) })
  return (
    <EmailText className={className} style={{ ...paint(light), ...pretty, margin: 0 }}>
      {props.children}
    </EmailText>
  )
}

/** Props for CardBody: the text. */
export interface CardBodyProps {
  children?: React.ReactNode
}

/** Two to four lines of `type-body-ui` in `--primary12` (`--role-muted` on a disabled card). */
export function CardBody(props: CardBodyProps) {
  const scope = emailScope(props)
  const muted = cards.get(scope.chain)?.disabled === true
  const { light, dark, print } = resolve(scope)
  const paint = (read: Read): React.CSSProperties => ({ ...roleStyle('bodyUi', read), color: read(muted ? '--role-muted' : '--primary12') })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow('bodyUi', light), print: paint(print) })
  return (
    <div className={className} style={{ ...paint(light), margin: 0 }}>
      {props.children}
    </div>
  )
}

/** Props for CardFooter: the action. */
export interface CardFooterProps {
  /** A `size="sm"` outline Button, or a standalone "Read More" Link. */
  children?: React.ReactNode
}

/**
 * The action row (§12.2 part `action`): a sm outline Button or a standalone
 * Link, `--size-px-2` apart, centred in a block card. Below 480 px it
 * stacks and its links fill the row, as the web's does in a card narrower
 * than 360 px. Removed while the card is `disabled`.
 */
export function CardFooter(props: CardFooterProps) {
  const scope = emailScope(props)
  if (cards.get(scope.chain)?.disabled === true) return null
  const centered = cards.get(scope.chain)?.kind === 'block'
  const items = expandItems(props.children, scope)
  const gap = sizePx[2]
  // Stacked, an editorial row fills the card; a block card's stays as wide as its widest action, centred.
  const row = centered ? undefined : scope.styles.add({ light: {}, narrow: { width: '100%' } })
  const cell = (index: number) => {
    const name = scope.styles.add({
      light: {},
      narrow: { display: 'block', width: '100%', paddingLeft: '0', paddingTop: px(index > 0 ? gap : 0), textAlign: 'left' },
    })
    // The stack guard stretches each action across the row (§1.11.11 rule 5): a Link, or a contained
    // Button's pill inside the span that holds it and its printed address.
    if (name) {
      scope.styles.addRaw(
        'base',
        `${name}>a`,
        `.${name}>a,.${name}>span,.${name}>span>a{display:block!important}`,
        'narrow'
      )
    }
    return name
  }
  return (
    <Row
      className={row}
      align={centered ? 'center' : undefined}
      width={undefined}
      style={{ width: 'auto', margin: centered ? '0 auto' : 0 }}
    >
      {items.map((child, index) => (
        <Column key={index} className={cell(index)} style={{ padding: 0, paddingLeft: index > 0 ? px(gap) : 0, verticalAlign: 'middle' }}>
          {child}
        </Column>
      ))}
    </Row>
  )
}
