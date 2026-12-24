import * as React from 'react'
import { Column, Hr, Row, Section } from 'react-email'

import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { Paragraph as EmailText } from '../../utils/email/paragraph'
import { portrait, type PortraitSize } from '../../utils/email/portrait'
import { componentNode, resolve, turnedScope, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx, type Responsive } from '../../utils/email/tokens'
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

/** The quote each part sits in, by the chain of the scope the Quote hands its parts. */
const quotes = new WeakMap<EmailScope['chain'], QuoteState>()

function roleStyle(role: TypeRole, read: Read): React.CSSProperties {
  return typeStyle(role, read)
}

function roleNarrow(role: TypeRole, read: Read): React.CSSProperties | undefined {
  return typeNarrow(role, read)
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
 * shows whole. It moves above the words by the screen's width, not the
 * frame's: below 360 px, or 480 px in a field. The web's `render` (the
 * element) is not taken.
 */
export function Quote(props: QuoteProps) {
  const { kind, duplicate, primary, secondary, children } = props
  const scope = emailScope(props)
  const figure: EmailScope = { ...scope, chain: [...scope.chain, componentNode(scope, { primary, secondary })] }
  quotes.set(figure.chain, { kind, primary, secondary })
  const { light, dark, print } = resolve(figure)
  const ink = (read: Read): React.CSSProperties => ({ color: read('--primary12') })
  const isDuplicate = kind === 'pull' && duplicate === true
  const Root = isDuplicate ? 'aside' : 'figure'
  // In print a quote is kept whole on a page; a pull quote that repeats the text is hidden [D174].
  const className = scope.styles.add({
    light: ink(light),
    dark: ink(dark),
    print: { ...ink(print), breakInside: 'avoid', ...(isDuplicate ? { display: 'none' } : null) },
  })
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
    // The glyph moves above the words, which take the whole frame, as the web's does in a frame under 320 px: only a
    // field leaves it under that at 360 px (328 px less the field's padding and edge); elsewhere, below 360 px.
    const above = scope.value.kind === 'field' ? 'narrow' : 'guard'
    const cell = scope.styles.add({ light: {}, [above]: { display: 'block' } })
    const words = scope.styles.add({ light: {}, [above]: { display: 'block', width: 'auto', paddingLeft: '0' } })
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
            <Column className={cell} style={{ padding: 0, verticalAlign: 'top' }}>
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
            <Column width="100%" className={words} style={{ width: '100%', padding: 0, paddingLeft: px(sizePx[2]), verticalAlign: 'top' }}>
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
  /** The words: text and inline elements for one paragraph, or a `<p>` per paragraph for several. Curly quotes only. */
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
  const kind = quotes.get(scope.chain)?.kind ?? 'block'
  const { light, dark, print } = resolve(scope)
  const role: TypeRole = kind === 'block' ? 'body' : 'quote'
  // Epigraph: the quote role at --font-weight-7.
  const paint = (read: Read): React.CSSProperties => ({
    ...roleStyle(role, read),
    ...(kind === 'epigraph' ? { fontWeight: 700 } : null),
    color: read('--primary12'),
  })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow(role, light), print: paint(print) })
  /** A paragraph's type, in its own direction and language where it says one. */
  const painted = (own: { dir?: string; lang?: string }) => {
    const at = turnedScope(scope, own)
    if (at === scope) return { className, style: paint(light) }
    const readers = resolve(at)
    return {
      className: at.styles.add({ light: paint(readers.light), dark: paint(readers.dark), narrow: roleNarrow(role, readers.light), print: paint(readers.print) }),
      style: paint(readers.light),
    }
  }

  // The paragraphs, as the web's blockquote holds them: each `<p>` one, and each run of text and inline elements between them one.
  const paragraphs: { children: React.ReactNode; style?: React.CSSProperties; own?: { dir?: string; lang?: string } }[] = []
  let run: React.ReactNode[] = []
  const close = () => {
    if (run.some((child) => typeof child !== 'string' || child.trim() !== '')) paragraphs.push({ children: run })
    run = []
  }
  for (const child of flatten(children)) {
    if (React.isValidElement<{ children?: React.ReactNode; style?: React.CSSProperties; dir?: string; lang?: string }>(child) && child.type === 'p') {
      close()
      const { children: text, style, dir, lang } = child.props
      paragraphs.push({ children: text, style, own: { dir, lang } })
    } else {
      run.push(child)
    }
  }
  close()
  // `.text > p`: no margins of their own; `p + p` --size-px-3 apart.
  const words = paragraphs.map((paragraph, index) => {
    const type = painted(paragraph.own ?? {})
    return (
      <EmailText
        key={index}
        {...paragraph.own}
        className={type.className}
        style={{ ...type.style, ...pretty, margin: 0, marginTop: index === 0 ? 0 : px(sizePx[3]), ...paragraph.style }}
      >
        {paragraph.children}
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
  const kind = quotes.get(scope.chain)?.kind ?? 'block'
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
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), narrow: roleNarrow(role, light), print: paint(print) })
  return (
    <Element className={className} style={{ ...paint(light), display: 'block', margin: 0, fontStyle: 'normal' }}>
      {props.children}
    </Element>
  )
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
 * A photo (`src`), set through the email Image with `radius="round"`, or
 * the initials face: `--primary1` with `--primary12` caps in the UI sans at
 * weight 700, a nested white face [D144]. Blocked, a photo keeps its ring
 * and size. Outlook on Windows draws it square. In print the ring is
 * `--border-size-1` and the photo grayscale, as Profile's portrait prints.
 */
export function QuotePortrait(props: QuotePortraitProps) {
  const { src, alt, size = 'md', children } = props
  const scope = emailScope(props)
  const quote = quotes.get(scope.chain)
  const avatar = componentNode(scope, { primary: props.primary ?? quote?.primary, secondary: props.secondary ?? quote?.secondary })
  return portrait(scope, avatar, { src, alt, size, children })
}
