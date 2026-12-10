import * as React from 'react'
import { Column, Hr, Img, Row, Section, Text as EmailText } from 'react-email'

import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { altText } from '../../utils/email/image'
import { componentNode, groundEmailScope, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, fluid, px, sizePx, type Responsive } from '../../utils/email/tokens'
import { typeNarrow, typePrint, typeSize, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { Stack } from '../stack/Stack'

/*
 * Testimonial & Quote (§12.8) in email: the web Quote's five builds, as a
 * `figure` with a `blockquote` and a `figcaption`, laid out with tables.
 * The Quote hands its parts its scope, and they read its kind from it,
 * since email components have no context. Every ink is --primary12.
 *
 * In print (quote.module.css) the words, rules and frame print black, a
 * duplicate pull quote drops, and a portrait whose image is blocked keeps
 * its ring and shows its alt text.
 */

/** The five quote builds (§12.8). */
export type QuoteKind = 'band' | 'framed' | 'pull' | 'block' | 'epigraph'

interface QuoteState {
  kind: QuoteKind
  primary?: PrimaryScale
  secondary?: RadixScale
}

/** The quote each part sits in, by the scope the Quote hands its parts. */
const quotes = new WeakMap<EmailScope, QuoteState>()

function roleStyle(role: TypeRole, read: Read): React.CSSProperties {
  return typeStyle(role, read)
}

function roleNarrow(role: TypeRole): React.CSSProperties | undefined {
  return typeNarrow(role)
}

/** reset.css: paragraphs, quotes and captions avoid a lone last word; long words break. */
const pretty = { textWrap: 'pretty', overflowWrap: 'break-word' } as React.CSSProperties

/** Fragments flattened and empty children dropped. */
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

type QuoteKindProps =
  | {
      /** A pull quote: `type-quote` followed by a short rule, no attribution. */
      kind: 'pull'
      /**
       * The pull quote repeats text from the email: it renders as an
       * `aside` hidden from assistive technology and is hidden in print
       * [D174]. Default `false`.
       */
      duplicate?: boolean
    }
  | {
      /**
       * `band`: a centered testimonial alone on its ground. `framed`: a
       * testimonial in a `--border-size-2` outline with a heavy open-quote
       * glyph. `block`: a quoted passage in `type-body` behind a
       * `--border-size-2-25` left rule. `epigraph`: 1–2 lines of display
       * bold italic, with no quote marks.
       */
      kind: Exclude<QuoteKind, 'pull'>
      /** Pull quotes only. */
      duplicate?: never
    }

/** Props for Quote: the kind (and `duplicate`) and the color axes of the web Quote. */
export type QuoteProps = QuoteKindProps & {
  /** Primary Radix scale: text, mark, rules, frame and attribution. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: only a linked source's underline (`--role-accent`). Never defaulted. */
  secondary?: RadixScale
  /** `QuoteText`, then for testimonials a `QuoteAttribution`. */
  children?: React.ReactNode
}

/** `--fgd-font-size-quote` × 3: the framed kind's open-quote glyph (`.mark`); in print, of the quote's 14 pt. */
const markSize: Responsive<number> = { wide: 3 * typeSize('quote').wide, narrow: 3 * typeSize('quote').narrow }
const markPrint = 3 * parseFloat(String(typePrint('quote').fontSize))

/**
 * The Quote (§12.8) in email: a `figure` holding `QuoteText` (the
 * `blockquote`) and, for testimonials, a `QuoteAttribution` (`figcaption`)
 * with `QuoteName`, `QuoteRole`, an optional `QuotePortrait` and an
 * optional `QuoteSource`. Keep band and framed testimonials to 40 words, and
 * never fabricate or anonymize an attribution.
 *
 * What differs from the web: the band's 45ch measure never binds at the
 * email's widths, so it is left out; the pull quote's hanging punctuation
 * shows only where the client supports it (Apple Mail); the framed glyph
 * is the display face's “ clipped to 0.75 em, which Outlook on Windows
 * shows whole. The web's `render` (the element) is not taken.
 */
export function Quote(props: QuoteProps) {
  const { kind, duplicate, primary, secondary, children } = props
  const scope = emailScope(props)
  const figure: EmailScope = { ...scope, chain: [...scope.chain, componentNode(scope, { primary, secondary })] }
  quotes.set(figure, { kind, primary, secondary })
  const { light, dark, print } = resolve(figure)
  const ink = (read: Read): React.CSSProperties => ({ color: read('--primary12') })
  const isDuplicate = kind === 'pull' && duplicate === true
  const Root = isDuplicate ? 'aside' : 'figure'
  // A pull quote that repeats the text is hidden in print [D174].
  const className = scope.styles.add({ light: ink(light), dark: ink(dark), print: { ...ink(print), ...(isDuplicate ? { display: 'none' } : null) } })
  const content = <ScopeChildren scope={figure}>{children}</ScopeChildren>

  if (kind === 'framed') {
    // The frame: --border-size-2 --primary12, square corners, --size-px-7 in; the glyph at the top start,
    // the words beside it after --size-px-2.
    const frame = (read: Read): React.CSSProperties => ({ borderColor: read('--primary12') })
    const mark = (read: Read): React.CSSProperties => ({
      fontFamily: read('--fgd-font-display'),
      fontVariationSettings: "'SOFT' 0, 'WONK' 0",
      fontWeight: 900,
      fontStyle: 'normal',
      ...(read.mode === 'print'
        ? { fontSize: `${markPrint}pt`, lineHeight: `${markPrint}pt`, height: `${0.75 * markPrint}pt` }
        : { fontSize: px(markSize.wide), lineHeight: px(markSize.wide), height: px(0.75 * markSize.wide) }),
      color: read('--primary12'),
    })
    return (
      <Root className={className} style={{ ...ink(light), margin: 0 }}>
        <Section
          className={scope.styles.add({ light: frame(light), dark: frame(dark), print: frame(print) })}
          style={{
            ...frame(light),
            width: '100%',
            borderCollapse: 'separate',
            borderWidth: px(borderPx[2]),
            borderStyle: 'solid',
            borderRadius: 0,
            padding: px(sizePx[7]),
          }}
        >
          <Row>
            <Column style={{ padding: 0, verticalAlign: 'top' }}>
              <div
                aria-hidden="true"
                className={scope.styles.add({
                  light: mark(light),
                  dark: mark(dark),
                  print: mark(print),
                  narrow: { fontSize: px(markSize.narrow), lineHeight: px(markSize.narrow), height: px(0.75 * markSize.narrow) },
                })}
                style={{ ...mark(light), overflow: 'hidden' }}
              >
                {'“'}
              </div>
            </Column>
            <Column width="100%" style={{ width: '100%', padding: 0, paddingLeft: px(sizePx[2]), verticalAlign: 'top' }}>
              {content}
            </Column>
          </Row>
        </Section>
      </Root>
    )
  }

  return (
    <Root
      className={className}
      aria-hidden={isDuplicate ? true : undefined}
      style={{ ...ink(light), margin: 0, ...(kind === 'band' ? { textAlign: 'center' } : null) }}
    >
      {content}
    </Root>
  )
}

/** Props for QuoteText: the quoted words, and the source's URL. */
export interface QuoteTextProps {
  /** The `blockquote`'s `cite`: the URL of the source. */
  cite?: string
  /** The words: a string per paragraph (an array of strings for several). Curly quotes only. */
  children?: React.ReactNode
}

/**
 * The quoted words, a `blockquote`: `type-quote` for band, framed and pull;
 * `type-body` behind the left rule for block; display bold italic for
 * epigraph. Paragraphs sit `--size-px-3` apart. A pull quote closes with
 * its short rule.
 */
export function QuoteText(props: QuoteTextProps) {
  const { cite, children } = props
  const scope = emailScope(props)
  const kind = quotes.get(scope)?.kind ?? 'block'
  const { light, dark, print } = resolve(scope)
  const role: TypeRole = kind === 'block' ? 'body' : 'quote'
  // Epigraph: the quote role at --font-weight-7.
  const paint = (read: Read): React.CSSProperties => ({
    ...roleStyle(role, read),
    ...(kind === 'epigraph' ? { fontWeight: 700 } : null),
    color: read('--primary12'),
  })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow(role), print: paint(print) })

  // `.text > p`: no margins of their own; `p + p` --size-px-3 apart.
  let paragraph = 0
  // Each string is a paragraph, as each `<p>` is.
  const words = flatten(children).map((child, index) => {
    const text = typeof child === 'string' || typeof child === 'number'
    if (!text && (!React.isValidElement<{ children?: React.ReactNode; style?: React.CSSProperties }>(child) || child.type !== 'p')) return child
    const first = paragraph++ === 0
    const own = text ? undefined : (child as React.ReactElement<{ children?: React.ReactNode; style?: React.CSSProperties }>).props
    return (
      <EmailText key={index} className={className} style={{ ...paint(light), ...pretty, margin: 0, marginTop: first ? 0 : px(sizePx[3]), ...own?.style }}>
        {text ? child : own?.children}
      </EmailText>
    )
  })

  const rule = (read: Read): React.CSSProperties => ({ borderTopColor: read('--primary12') })
  const blockquote = (
    <blockquote
      cite={cite}
      className={className}
      style={{ ...paint(light), ...pretty, margin: 0, padding: 0, ...(kind === 'pull' ? { hangingPunctuation: 'first last' } : null) }}
    >
      {words}
      {kind === 'pull' ? (
        // The pull quote's rule: --size-px-8 long, --border-size-1 --primary12, --size-px-3 below the words.
        <Hr
          aria-hidden="true"
          className={scope.styles.add({ light: rule(light), dark: rule(dark), print: rule(print) })}
          style={{
            width: px(sizePx[8]),
            borderTop: `${px(borderPx[1])} solid ${rule(light).borderTopColor}`,
            margin: `${px(sizePx[3])} 0 0 0`,
          }}
        />
      ) : null}
    </blockquote>
  )
  if (kind !== 'block') return blockquote

  // Blockquote: indented --size-px-5 behind a --border-size-2-25 left rule, drawn by a cell for Outlook.
  const edge = (read: Read): React.CSSProperties => ({ borderLeftColor: read('--primary12') })
  return (
    <Row>
      <Column
        className={scope.styles.add({ light: edge(light), dark: edge(dark), print: edge(print) })}
        style={{
          ...edge(light),
          padding: 0,
          paddingLeft: px(sizePx[5]),
          borderLeftWidth: px(borderPx['2-25']),
          borderLeftStyle: 'solid',
        }}
      >
        {blockquote}
      </Column>
    </Row>
  )
}

/** Props for QuoteAttribution: who said it. */
export interface QuoteAttributionProps {
  /** `QuotePortrait`, then `QuoteName` over `QuoteRole`, then an optional `QuoteSource`. */
  children?: React.ReactNode
}

/**
 * Who said it, `--size-px-5` below the quote: `QuotePortrait`, then
 * `QuoteName` over `QuoteRole` (a line break, never a pipe), then an
 * optional `QuoteSource`. Beside the portrait, or centered under it in a
 * band quote, `--size-px-2` apart.
 */
export function QuoteAttribution(props: QuoteAttributionProps) {
  const scope = emailScope(props)
  const kind = quotes.get(scope)?.kind ?? 'block'
  const { light, dark, print } = resolve(scope)
  const ink = (read: Read): React.CSSProperties => ({ color: read('--primary12') })
  const items = flatten(props.children)
  const portraits = items.filter((child) => React.isValidElement(child) && child.type === QuotePortrait)
  const lines = items.filter((child) => !(React.isValidElement(child) && child.type === QuotePortrait))

  let layout: React.ReactNode = lines
  if (kind === 'band') {
    // Band: a centered column, --size-px-2 apart. The portrait keeps the start edge, as on the web,
    // where its `align-self: start` outranks the band's centering.
    layout = (
      <Stack gap={2} align="center">
        {portraits}
        {lines}
      </Stack>
    )
  } else if (portraits.length > 0) {
    // The portrait at the start, the name and role beside it after --size-px-2-5, from its top: on the
    // web the portrait spans three rows, and the space it needs beyond the lines goes to the last.
    layout = (
      <Row>
        <Column style={{ padding: 0, verticalAlign: 'top' }}>{portraits}</Column>
        <Column width="100%" style={{ width: '100%', padding: 0, paddingLeft: px(sizePx['2-5']), verticalAlign: 'top' }}>
          {lines}
        </Column>
      </Row>
    )
  }

  return (
    <Section style={{ paddingTop: px(sizePx[5]) }}>
      <figcaption className={scope.styles.add({ light: ink(light), dark: ink(dark), print: ink(print) })} style={{ ...ink(light), ...pretty, margin: 0 }}>
        {layout}
      </figcaption>
    </Section>
  )
}

/** Props for QuoteName: the person's name. */
export interface QuoteNameProps {
  children?: React.ReactNode
}

/** The person's name: `type-label` caps in `--primary12`, on its own line. */
export function QuoteName(props: QuoteNameProps) {
  return line(props, 'label', 'div')
}

/** Props for QuoteRole: the role or affiliation. */
export interface QuoteRoleProps {
  children?: React.ReactNode
}

/** Role or affiliation under the name: `type-caption` in `--primary12`. */
export function QuoteRole(props: QuoteRoleProps) {
  return line(props, 'caption', 'div')
}

/** Props for QuoteSource: the source's title. */
export interface QuoteSourceProps {
  /** The title; link it with an email `Link` inside, which owns the `--role-accent` underline. */
  children?: React.ReactNode
}

/** The source title in a `cite` (`type-caption`, upright). */
export function QuoteSource(props: QuoteSourceProps) {
  return line(props, 'caption', 'cite')
}

/** An attribution line: its role and ink, on a line of its own. */
function line(props: { children?: React.ReactNode }, role: TypeRole, Element: 'div' | 'cite') {
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope)
  const paint = (read: Read): React.CSSProperties => ({ ...roleStyle(role, read), color: read('--primary12') })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow(role), print: paint(print) })
  return (
    <Element className={className} style={{ ...paint(light), display: 'block', margin: 0, fontStyle: 'normal' }}>
      {props.children}
    </Element>
  )
}

type PortraitSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/**
 * The Avatar sizes (§10.12, §1.5.12): the diameter, the ring and the
 * initials. Up to 40 px a `--border-size-1` `--role-rule` ring; from 64 px
 * `--border-size-2` `--primary12`. Initials: --font-size-0 (12 px),
 * --font-size-1 (16 px), --font-size-4 (24 px), --fgd-font-size-display.
 */
const portraits: Record<PortraitSize, { size: number; ring: number; initials: Responsive<number> }> = {
  xs: { size: sizePx[5], ring: borderPx[1], initials: fluid(12, 12) },
  sm: { size: sizePx[7], ring: borderPx[1], initials: fluid(12, 12) },
  md: { size: 40, ring: borderPx[1], initials: fluid(16, 16) },
  lg: { size: sizePx[9], ring: borderPx[2], initials: fluid(24, 24) },
  xl: { size: 128, ring: borderPx[2], initials: fluid(34, 49) },
}

/** Props for QuotePortrait: the photo or the initials, the size and the color axes. */
export interface QuotePortraitProps {
  /** The photo: an absolute URL, cropped to the circle. */
  src?: string
  /** The photo's alt text, shown in the ring where images are blocked. Default empty: the name is beside it. */
  alt?: string
  /** `xs` 24, `sm` 32, `md` 40 (default), `lg` 64, `xl` 128 px. */
  size?: PortraitSize
  /** Primary Radix scale: the ring. Default: the quote's. */
  primary?: PrimaryScale
  /** Secondary Radix scale, accepted for the shared contract. Default: the quote's. */
  secondary?: RadixScale
  /**
   * 1–2 initials, shown when there is no `src`: an email can't swap them in
   * when a photo fails, as the web's AvatarFallback does.
   */
  children?: React.ReactNode
}

/**
 * The portrait: an Avatar (§10.12) at 40 px (`md`) with its `--role-rule`
 * ring, taking the quote's `primary` and `secondary` unless given its own.
 * A photo (`src`), or the initials face: `--primary1` with `--primary12`
 * caps in the UI sans at weight 700, a nested white face [D144]. Outlook on
 * Windows draws it square.
 */
export function QuotePortrait(props: QuotePortraitProps) {
  const { src, alt = '', size = 'md', children } = props
  const scope = emailScope(props)
  const quote = quotes.get(scope)
  const avatar = componentNode(scope, { primary: props.primary ?? quote?.primary, secondary: props.secondary ?? quote?.secondary })
  const { light, dark, print } = resolve(scope, avatar)
  const spec = portraits[size]
  const inner = spec.size - 2 * spec.ring
  const ring = (read: Read): React.CSSProperties => ({ borderColor: read(spec.ring > 1 ? '--primary12' : '--role-rule') })
  const frame: React.CSSProperties = {
    display: 'block',
    width: px(inner),
    height: px(inner),
    borderWidth: px(spec.ring),
    borderStyle: 'solid',
    borderRadius: '50%',
    margin: 0,
  }

  if (src) {
    // Blocked, the photo keeps its size and ring, its alt text (if any) a caption in it.
    const photo = (read: Read): React.CSSProperties => ({ ...altText(read), ...ring(read) })
    return (
      <Img
        src={src}
        alt={alt}
        width={inner}
        height={inner}
        className={scope.styles.add({ light: photo(light), dark: photo(dark), print: photo(print) })}
        style={{ ...photo(light), ...frame, objectFit: 'cover', overflow: 'hidden' }}
      />
    )
  }

  // The frame and its ring, around the initials face: --primary1 with --primary12 caps [D144].
  const face = resolve(groundEmailScope({ ...scope, chain: [...scope.chain, avatar] }, { preset: 'white', kind: 'face' }).scope)
  const initials = (read: Read): React.CSSProperties => ({
    backgroundColor: read('--primary1'),
    color: read('--primary12'),
    fontFamily: read('--fgd-font-ui'),
  })
  return (
    <div className={scope.styles.add({ light: ring(light), dark: ring(dark), print: ring(print) })} style={{ ...frame, ...ring(light) }}>
      <div
        className={scope.styles.add({
          light: initials(face.light),
          dark: initials(face.dark),
          print: initials(face.print),
          narrow: spec.initials.narrow !== spec.initials.wide ? { fontSize: px(spec.initials.narrow) } : undefined,
        })}
        style={{
          ...initials(face.light),
          width: px(inner),
          height: px(inner),
          borderRadius: '50%',
          fontSize: px(spec.initials.wide),
          fontWeight: 700,
          lineHeight: px(inner),
          letterSpacing: 0,
          textTransform: 'uppercase',
          textAlign: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  )
}
