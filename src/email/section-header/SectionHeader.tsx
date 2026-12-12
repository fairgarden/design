import * as React from 'react'
import { Column, Heading, Hr, Link as EmailLink, Row, Section } from 'react-email'

import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { Glyph, glyphPx } from '../../utils/email/glyph'
import { Paragraph as Text } from '../../utils/email/paragraph'
import { linkPrintUrl, printOnly, urlType } from '../../utils/email/print'
import { componentNode, resolve, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx, type Responsive } from '../../utils/email/tokens'
import { typeLeading, typeNarrow, typePrint, typeRoles, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/** The §11.8 builds an email takes. */
export type SectionHeaderKind = 'editorial' | 'trailed' | 'scene' | 'technical'

/** The "See all" link: a standalone link in `type-label` caps with a trailing arrow. */
export interface SectionHeaderSeeAll {
  /** The destination. */
  href: string
  /** The link's words, "See all", authored in sentence case; the style sets the caps. */
  label: React.ReactNode
}

interface SectionHeaderCommonProps {
  /**
   * `band` (default): an `h2` in `type-h2`, the section head in
   * `--role-heading`. `module`: an `h3` in `type-itemhead` in `--primary12`
   * (an item head, not a section head [D60]).
   */
  level?: 'band' | 'module'
  /** Primary Radix scale: the eyebrow, lede, module heading and rules. Never defaulted; omitted, it inherits the band or field [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the band heading and kicker (`--role-heading`), the "See all" underline (`--role-accent`) and its hover ink. Never defaulted. */
  secondary?: RadixScale
  /** The heading text: what the section says. Required: an eyebrow is never the only heading. */
  heading: React.ReactNode
  /** The heading's `id`. */
  headingId?: string
  /** Why it matters: `type-lead` in `--primary12`. */
  lede?: React.ReactNode
  /** Where to go next: below the lede. */
  seeAll?: SectionHeaderSeeAll
  /** The action row: email Buttons (the scene opener's pill). */
  children?: React.ReactNode
}

type SectionHeaderKindProps =
  | {
      /** `editorial` (default): eyebrow, hairline, content. */
      kind?: 'editorial'
      /** What kind of thing this is: `type-eyebrow` caps in `--primary12`, over its hairline. */
      eyebrow?: React.ReactNode
      kicker?: never
      number?: never
    }
  | {
      /** `trailed`: a display-serif kicker over the heading, both centred. */
      kind: 'trailed'
      /** The kicker: `type-kicker` in `--role-heading`, a section head. */
      kicker: React.ReactNode
      eyebrow?: never
      number?: never
    }
  | {
      /** `scene`: heading, lede and pill, all centred. */
      kind: 'scene'
      eyebrow?: never
      kicker?: never
      number?: never
    }
  | {
      /** `technical`: a mono section number and a caps label with a colon, over a rule. */
      kind: 'technical'
      /** The section number, e.g. "03", in `type-data`. */
      number: React.ReactNode
      /** The label, in `type-label` caps; the colon is added. */
      eyebrow: React.ReactNode
      kicker?: never
    }

/** Props for SectionHeader: the kind with its parts, the level and the color axes of the web SectionHeader. */
export type SectionHeaderProps = SectionHeaderCommonProps & SectionHeaderKindProps

type Width = keyof Responsive<number>

/**
 * The webfonts' line metrics, in em: the ascent and descent a browser lays a
 * line out with, and the cap height `text-box` trims to.
 */
const faceMetrics: Record<string, { ascent: number; descent: number; cap: number }> = {
  '--fgd-font-display': { ascent: 0.978, descent: 0.255, cap: 0.7 },
  '--fgd-font-ui': { ascent: 0.95, descent: 0.25, cap: 0.7 },
  '--fgd-font-mono': { ascent: 1.025, descent: 0.275, cap: 0.698 },
}

/**
 * What `text-box: trim-both cap alphabetic` takes off a part's first line
 * above its cap height and its last line below its baseline, in px, as the
 * browser lays the line out: ascent and descent rounded to the pixel, the
 * leading's top half floored. No email client trims, so the gaps the web
 * measures between trimmed parts [D74, D100] are measured from these.
 */
function trim(role: TypeRole, width: Width, read: Read): { top: number; bottom: number } {
  const spec = typeRoles[role]
  const metrics = faceMetrics[spec.family]
  const size = spec.size[width]
  const ascent = Math.round(metrics.ascent * size)
  const descent = Math.round(metrics.descent * size)
  const leading = size * typeLeading(role, read) - ascent - descent
  const above = Math.floor(leading / 2)
  return { top: above + ascent - metrics.cap * size, bottom: leading - above + descent }
}

const both = (value: (width: Width) => number): Responsive<number> => ({ wide: value('wide'), narrow: value('narrow') })

/** `--fgd-space-eyebrow-rule` and `--fgd-space-eyebrow-content` [D100]. */
const eyebrowRule = 14
const eyebrowContent = 19
/** The trail kicker's row: the trail art's 56 px height, the kicker centred in it. */
const trailRow = 56

/**
 * The opener of an email section (§11.8): eyebrow → heading → lede →
 * action, in the web SectionHeader's builds, inks and type, resolved in the
 * header's own scope [D148]. Gaps are the web's visual gaps: email clients
 * don't trim text boxes, so each margin takes off the half-leading the web
 * trims, and the header's first and last lines keep theirs (a few px more
 * space above and below than on the web).
 *
 * `trailed` drops its `ornament-trail` (dashed SVG art email clients don't
 * all show): the kicker sits centred over the heading in the trail's row.
 * Left out: `anchored` (the sticker drawing and its halo set on the cap
 * height) and `topic` (the §10 Tag has no email twin). The heading row's
 * "See all" at `--lg-n-above` is a page-frame rule an email never reaches;
 * its arrow keeps its rest weight on hover. Dropped: `render`, the `div`
 * props and `seeAll.render` (no Base UI in email).
 *
 * In print (section-header.module.css) the header is kept whole and with
 * what follows, the parts print black at their print sizes; "See all" drops its arrow and its 44 px row and prints "Label
 * (URL)", the URL at any length, as the email Link prints it.
 */
export function SectionHeader(props: SectionHeaderProps) {
  const { kind = 'editorial', level = 'band', primary, secondary, heading, headingId, lede, seeAll, eyebrow, kicker, number, children } = props
  const scope = emailScope(props)
  const node = componentNode(scope, { primary, secondary })
  const { light, dark, print } = resolve(scope, node)
  const inner = { ...scope, chain: [...scope.chain, node] }

  const centred = kind === 'trailed' || kind === 'scene'
  const textAlign = centred ? 'center' : 'left'
  const headingRole: TypeRole = level === 'module' ? 'itemhead' : 'h2'
  const headingInk = level === 'module' ? '--primary12' : '--role-heading'

  /** A text part in its role and ink, with its space above at each width; headings balance their lines, paragraphs wrap pretty (reset.css). */
  const textPart = (role: TypeRole, ink: string, above?: Responsive<number>, wrap: 'balance' | 'pretty' = 'pretty') => {
    const paint = (read: Read): React.CSSProperties => ({ ...typeStyle(role, read), color: read(ink) })
    const narrow = { ...typeNarrow(role, light), ...(above && above.narrow !== above.wide ? { marginTop: px(above.narrow) } : null) }
    return {
      className: scope.styles.add({ light: paint(light), dark: paint(dark), print: paint(print), narrow: Object.keys(narrow).length > 0 ? narrow : undefined }),
      style: { ...paint(light), margin: 0, marginTop: px(above?.wide ?? 0), textWrap: wrap, overflowWrap: 'break-word' } as React.CSSProperties,
    }
  }

  // The rule under the eyebrow: --border-size-1 in --role-hairline, margin to margin.
  const rule = (bottomTrim: (width: Width) => number) => {
    const ink = (read: Read): React.CSSProperties => ({ borderTopColor: read('--role-hairline') })
    const above = both((width) => eyebrowRule - bottomTrim(width))
    const below = both((width) => eyebrowContent - trim(headingRole, width, light).top)
    return (
      <Hr
        className={scope.styles.add({
          light: ink(light),
          dark: ink(dark),
          print: ink(print),
          narrow: { marginTop: px(above.narrow), marginBottom: px(below.narrow) },
        })}
        style={{
          width: '100%',
          height: 0,
          margin: `${px(above.wide)} 0 ${px(below.wide)}`,
          padding: 0,
          border: 'none',
          borderTop: `${px(borderPx[1])} solid ${ink(light).borderTopColor}`,
        }}
      />
    )
  }

  let top: React.ReactNode = null
  let headingAbove: Responsive<number> | undefined
  if (kind === 'editorial' && eyebrow != null) {
    const part = textPart('eyebrow', '--primary12')
    top = (
      <>
        <Text className={part.className} style={part.style}>
          {eyebrow}
        </Text>
        {rule((width) => trim('eyebrow', width, light).bottom)}
      </>
    )
  } else if (kind === 'technical') {
    // The number row: the mono number and the caps label on one baseline, --size-px-2-5 apart.
    const row = textPart('label', '--primary12')
    const digits = textPart('data', '--primary12')
    top = (
      <>
        <Text className={row.className} style={{ ...row.style, textTransform: 'none' }}>
          <span className={digits.className} style={{ ...digits.style, marginRight: px(sizePx['2-5']) }}>
            {number}
          </span>
          <span style={{ textTransform: 'uppercase' }}>{eyebrow}:</span>
        </Text>
        {/* A flex row on the web, which text-box doesn't trim: the rule is 14 px below its box. */}
        {rule(() => 0)}
      </>
    )
  } else if (kind === 'trailed') {
    // The kicker centred in the trail's row, the heading --size-px-8-5 below the row.
    const part = textPart('kicker', '--role-heading')
    headingAbove = both((width) => sizePx['8-5'] - trim(headingRole, width, light).top)
    top = (
      <Row>
        <Column align="center" valign="middle" height={trailRow} style={{ height: px(trailRow), padding: 0, verticalAlign: 'middle', textAlign: 'center' }}>
          <Text className={part.className} style={part.style}>
            {kicker}
          </Text>
        </Column>
      </Row>
    )
  }

  const headingPart = textPart(headingRole, headingInk, headingAbove, 'balance')
  const ledePart = lede != null ? textPart('lead', '--primary12', both((width) => sizePx[5] - trim(headingRole, width, light).bottom - trim('lead', width, light).top)) : null
  // The last text part's baseline: what the "See all" link or the action row is measured from.
  const lastTrim = (width: Width) => trim(lede != null ? 'lead' : headingRole, width, light).bottom

  let seeAllNode: React.ReactNode = null
  if (seeAll != null) {
    // "See all →": type-label caps, the label underlined in --role-accent, a --fgd-size-hit row.
    const ink = (read: Read): React.CSSProperties => ({ ...typeStyle('label', read), color: read('--primary12') })
    const underline = (read: Read): React.CSSProperties => ({ textDecorationColor: read('--role-accent') })
    const arrow = (read: Read): React.CSSProperties => ({ color: read('--role-glyph') })
    const above = both((width) => sizePx[5] - lastTrim(width))
    // In print the row is the label's line (`min-block-size: auto`).
    const printLine = typePrint('label').lineHeight
    const row = scope.styles.add({
      light: { lineHeight: '44px' },
      narrow: { marginTop: px(above.narrow) },
      print: { fontSize: typePrint('label').fontSize, lineHeight: printLine },
    })
    const url = linkPrintUrl(seeAll.href, seeAll.label)
    // The row's own line is the link's, so it is the link's 44 px and no taller.
    const { fontFamily, fontSize, fontWeight } = ink(light)
    seeAllNode = (
      <Text className={row} style={{ margin: 0, marginTop: px(above.wide), fontFamily, fontSize, fontWeight, lineHeight: '44px', textAlign }}>
        <EmailLink
          href={seeAll.href}
          className={scope.styles.add({
            light: ink(light),
            dark: ink(dark),
            print: { ...ink(print), lineHeight: printLine },
            hover: { color: light('--role-link-hover') },
            darkHover: { color: dark('--role-link-hover') },
            narrow: typeNarrow('label', light),
          })}
          style={{
            ...ink(light),
            display: 'inline-block',
            lineHeight: '44px',
            whiteSpace: 'nowrap',
            textDecorationLine: 'none',
            verticalAlign: 'top',
          }}
        >
          <span
            className={scope.styles.add({ light: underline(light), dark: underline(dark), print: underline(print) })}
            style={{
              ...underline(light),
              textDecorationLine: 'underline',
              textDecorationThickness: px(borderPx['1-5']),
              textUnderlineOffset: '0.15em',
              textDecorationSkipInk: 'none',
            }}
          >
            {seeAll.label}
          </span>
          {/* The arrow doesn't print; the URL does, "(URL)" in type-url. */}
          <Glyph
            name="arrow_forward"
            className={scope.styles.add({ light: arrow(light), dark: arrow(dark), print: { display: 'none' } })}
            style={{ ...arrow(light), marginLeft: px(sizePx[2]), verticalAlign: 'top', marginTop: px((44 - glyphPx.inline) / 2) }}
          />
          {url === null ? null : printOnly(scope, { display: 'inline-block', style: { ...urlType(light), marginLeft: '0.25em' }, children: `(${url})` })}
        </EmailLink>
      </Text>
    )
  }

  let actions: React.ReactNode = null
  if (children != null) {
    // The web's wrapping flex row, --size-px-2-5 apart both ways: inline blocks between zero-size
    // spaces that word-spacing widens to the gap (dropped at a line's end), each block the gap
    // below the line above, the first line's taken off the space above the row.
    const gap = sizePx['2-5']
    const above = both((width) => Math.max(0, sizePx[5] - (seeAll != null ? 0 : lastTrim(width)) - gap))
    actions = (
      <Section
        tdClassName={above.narrow !== above.wide ? scope.styles.add({ light: {}, narrow: { paddingTop: px(above.narrow) } }) : undefined}
        style={{ paddingTop: px(above.wide), textAlign, fontSize: '0', lineHeight: '0', wordSpacing: px(gap) }}
      >
        {React.Children.toArray(children).map((child, index) => (
          <React.Fragment key={index}>
            {index > 0 ? ' ' : null}
            <span style={{ display: 'inline-block', verticalAlign: 'top', marginTop: px(gap), wordSpacing: 'normal' }}>{child}</span>
          </React.Fragment>
        ))}
      </Section>
    )
  }

  // Every slot sits in the header's scope, so a component in the eyebrow, heading or lede reads its scales.
  // In print the header is kept whole and with what follows it.
  return (
    <Section className={scope.styles.add({ light: {}, print: { breakInside: 'avoid', breakAfter: 'avoid' } })} style={{ textAlign }}>
      <ScopeChildren scope={inner}>
        {top}
        <Heading as={level === 'module' ? 'h3' : 'h2'} id={headingId} className={headingPart.className} style={headingPart.style}>
          {heading}
        </Heading>
        {ledePart != null ? (
          <Text className={ledePart.className} style={ledePart.style}>
            {lede}
          </Text>
        ) : null}
        {seeAllNode}
        {actions}
      </ScopeChildren>
    </Section>
  )
}
