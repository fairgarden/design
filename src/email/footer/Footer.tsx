import * as React from 'react'
import { Column, Heading, Link as EmailLink, Row, Section as EmailSection } from 'react-email'

import type { IconName } from '../../icons/paths'
import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { Glyph, glyphPx } from '../../utils/email/glyph'
import { Paragraph as Text } from '../../utils/email/paragraph'
import { phoneNumber } from '../../utils/email/phoneNumber'
import { printOnly } from '../../utils/email/print'
import { groundEmailScope, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import type { SitemapLink, SitemapSection } from '../../utils/navigation'
import type { BandPreset } from '../../utils/presets'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { Link } from '../link/Link'
import { Section } from '../section/Section'

/** The shared navigation data (utils/navigation), as the web Footer re-exports it. */
export type { SitemapLink, SitemapSection } from '../../utils/navigation'

/** One contact item: middle-dot separated in the contact line. */
export interface FooterContactItem {
  /** A caps label (the web's ruled grid); unused in email. */
  label?: string
  /** The text: an address, a number, an email. */
  value: string
  /** A `mailto:`, `tel:` or page link, underlined at rest. */
  href?: string
}

/** One social link, as text: Gmail and Outlook on Windows drop inline SVG, so an icon-only link would show nothing. */
export interface FooterSocialLink {
  label: string
  href: string
}

/** One legal link: manage preferences, unsubscribe, privacy. */
export interface FooterLegalLink {
  label: string
  href: string
}

type HeadingLevel = 2 | 3

type FooterSitemapProps =
  | {
      /**
       * The sitemap: the shared navigation data (utils/navigation), one group
       * per section, headed by its label and linked to its `href` [D187]. Keep
       * it short in an email.
       */
      sitemap: readonly SitemapSection[] | undefined
      /** The sitemap's accessible name: "Site". */
      sitemapLabel: string
      /** What the external links' mark says to assistive technology: Link's `externalLabel`, "(external site)". */
      externalLabel?: string
    }
  | { sitemap?: undefined; sitemapLabel?: string; externalLabel?: string }

type FooterLegalProps =
  | {
      /** The legal links (manage preferences, unsubscribe, privacy), above the ©. */
      legal: readonly FooterLegalLink[] | undefined
      /** The legal links' accessible name: "Legal". */
      legalLabel: string
    }
  | { legal?: undefined; legalLabel?: string }

interface FooterCommonProps {
  /**
   * The footer's band: `night` (default for `guide`, slate × green, amber
   * action), or a page ground (default `paper` for `minimal`). Never a
   * field [D177].
   */
  preset?: BandPreset
  /** The organization's name or lockup (an email Text, an Img), at the head of the brand column. */
  brand?: React.ReactNode
  /** The organization's name, first (bold) in the printed imprint. */
  organization?: React.ReactNode
  /** The action blocks: `FooterBlock`s (icon → heading → body → action), stacked. */
  blocks?: React.ReactNode
  /**
   * The postal address an email must carry (CAN-SPAM): mixed case, unlabeled
   * lines, one string per line. Shown in both kinds: the guide's brand
   * column, under the minimal kind's brand; and in the printed imprint.
   */
  address?: readonly string[] | React.ReactNode
  /** The contact line, middle-dot separated; links underlined at rest. */
  contact?: readonly FooterContactItem[]
  /** Social links, as text. */
  social?: readonly FooterSocialLink[]
  /** The © line, e.g. "© 2026 Riverbend Land Trust". */
  copyright?: React.ReactNode
  /** The colophon, `type-small`: why the reader got this email. */
  colophon?: React.ReactNode
  /** Heading level of the group headings. Default `2`. */
  headingLevel?: HeadingLevel
  /** Primary Radix scale: text and rules. Never defaulted; omitted, it inherits the band [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: icons, chevrons, contact underlines, link hover. Never defaulted. */
  secondary?: RadixScale
}

/** Props for Footer: the kind, the parts' content and the color axes. */
export type FooterProps = FooterCommonProps & FooterSitemapProps & FooterLegalProps & {
  /**
   * `guide` (default): the field-guide footer on the night band: action
   * blocks → brand, address, contact and social → sitemap → legal →
   * colophon. `minimal`: a page ground under a rule: the brand, one link
   * line, the legal row and the colophon.
   */
  kind?: 'guide' | 'minimal'
}

const headingTags = { 2: 'h2', 3: 'h3' } as const

/** The light, dark and print readers the footer's parts are painted through. */
interface Readers {
  light: Read
  dark: Read
  print: Read
}

/** A part's paint and type, in each mode, as one class and its inline style. */
function textStyle(scope: EmailScope, readers: Readers, role: TypeRole | null, ink: string, extra: React.CSSProperties = {}) {
  const paint = (read: Read): React.CSSProperties => ({ ...(role ? typeStyle(role, read) : null), color: read(ink), ...extra })
  return {
    className: scope.styles.add({
      light: paint(readers.light),
      dark: paint(readers.dark),
      print: paint(readers.print),
      narrow: role ? typeNarrow(role, readers.light) : undefined,
    }),
    style: paint(readers.light),
  }
}

/**
 * Items in a row that wraps as the web's flex row does, `gap` apart: inline
 * items between zero-size spaces that `word-spacing` widens to the gap (a
 * space at a line's end is dropped).
 */
function wrapRow(items: React.ReactNode[], gap: number) {
  // A list, as the web's `ul` is.
  return (
    <div role="list" style={{ fontSize: '0', lineHeight: '0', wordSpacing: px(gap) }}>
      {items.map((child, index) => (
        <React.Fragment key={index}>
          {index > 0 ? ' ' : null}
          <span role="listitem" style={{ wordSpacing: 'normal' }}>{child}</span>
        </React.Fragment>
      ))}
    </div>
  )
}

/** One level of fragments flattened: `blocks={<><FooterBlock … /><FooterBlock … /></>}`. */
function flatten(node: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(node).flatMap((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === React.Fragment ? React.Children.toArray(child.props.children) : [child]
  )
}

/**
 * The Footer (§11.13) as an email's closing band: the organization, the
 * postal address an email must carry, contact, a short list of links and the
 * legal row (manage preferences, unsubscribe, privacy) above the ©, in the
 * web Footer's band, type, rules, inks and link builds, resolved on its
 * Ground (`night` by default) [D148, D179]. Place it in Email as a band.
 *
 * The web's parts that apply keep its layout at the email's widths: action
 * blocks stacked, the brand column above the sitemap, its groups 2-up (one
 * column below 480 px), the legal links stacked above the ©. Links are the
 * email Link's `nav` list and muted builds, contact links its inline build.
 * Left out: the newsletter (`straddle`, `newsletterColumn`, `newsletter`,
 * `newsletterUrl`: no forms in email), the collapsed sitemap's Accordion,
 * the cropped sign-off wordmark (`signoff`, `wordmark`), back to top, the
 * `ruled` kind's cell grid, the imprint's "Printed on" (`locale`; an email
 * can't know when it is printed), the current-page bar (an email has no
 * current page) and the `footer` props. Social links are text, at the
 * column's edge (the web pulls its icon row 12 px into the margin so the
 * icons align). Unlike the web's, the minimal kind shows the address, under
 * the brand: an email must carry it. Its lists are `div`s with list roles.
 *
 * In print, as on the web (§7.12.3), only the imprint prints: the
 * `organization`, the address, the contact written out, the © and the
 * colophon, in `type-small` black above a `--border-size-1` rule, the band
 * white between its seams, `--size-px-3` in at the top. The blocks, brand
 * column, links and legal row drop: on paper a link can't be followed.
 */
export function Footer(props: FooterProps) {
  const {
    kind = 'guide',
    preset,
    brand,
    organization,
    blocks,
    sitemap = [],
    sitemapLabel,
    externalLabel,
    address,
    contact = [],
    social = [],
    legal = [],
    legalLabel,
    copyright,
    colophon,
    headingLevel = 2,
    primary,
    secondary,
  } = props
  const parent = emailScope(props)
  const ground = preset ?? (kind === 'guide' ? 'night' : 'paper')
  const { scope } = groundEmailScope(parent, { preset: ground, kind: 'band', primary, secondary })
  const readers = resolve(scope)
  const { light, dark, print } = readers
  const HeadingTag = headingTags[headingLevel]
  const part = (role: TypeRole | null, ink: string, extra?: React.CSSProperties) => textStyle(scope, readers, role, ink, extra)

  // Address: type-body-ui, mixed case, never italic.
  const addressNode = address != null ? (() => {
    const style = part('bodyUi', '--primary12', { fontStyle: 'normal' })
    const lines = Array.isArray(address)
      ? address.map((line, index) => <React.Fragment key={index}>{index > 0 ? <br /> : null}{line}</React.Fragment>)
      : address
    return <div className={style.className} style={style.style}>{lines}</div>
  })() : null

  // Contact line: middle dots with word spaces; each contact whole, underlined at rest (Link's inline build).
  const contactNode = contact.length > 0 ? (() => {
    const style = part('bodyUi', '--primary12')
    return (
      <Text className={style.className} style={{ ...style.style, margin: 0, textWrap: 'pretty' } as React.CSSProperties}>
        {contact.map((item, index) => (
          <React.Fragment key={item.value}>
            {index > 0 ? ' · ' : null}
            {item.href ? (
              <span style={{ display: 'inline-block', maxWidth: '100%', overflowWrap: 'anywhere' }}>
                <Link href={item.href}>{item.value}</Link>
              </span>
            ) : (
              phoneNumber(item.value, scope)
            )}
          </React.Fragment>
        ))}
      </Text>
    )
  })() : null

  // Social: text links in --fgd-size-hit targets, --size-px-2 apart; hover --role-link-hover only.
  const socialNode = social.length > 0 ? (() => {
    const ink = (read: Read): React.CSSProperties => ({ color: read('--primary12') })
    const hover = (read: Read): React.CSSProperties => ({ color: read('--role-link-hover') })
    const className = scope.styles.add({ light: ink(light), dark: ink(dark), print: ink(print), hover: hover(light), darkHover: hover(dark) })
    const rootType: React.CSSProperties = { fontFamily: light('--fgd-font-ui'), fontSize: '16px', fontWeight: 400 }
    // React Email's Link, its blue and underline overridden.
    return wrapRow(
      social.map((item) => (
        <EmailLink
          key={item.href}
          href={item.href}
          className={className}
          style={{ ...rootType, ...ink(light), display: 'inline-block', minWidth: '44px', lineHeight: '44px', textAlign: 'center', textDecorationLine: 'none' }}
        >
          {item.label}
        </EmailLink>
      )),
      sizePx[2]
    )
  })() : null

  const brandItems = [brand, addressNode, contactNode, socialNode].filter((item) => item != null && item !== false)

  // Sitemap links: type-body-ui list links (Link `nav` with `list`), each a --fgd-size-hit row.
  const bodyUi = part('bodyUi', '--primary12')
  const anchor = (link: SitemapLink) => (
    <span className={bodyUi.className} style={bodyUi.style}>
      <Link kind="nav" list external={link.external} externalLabel={externalLabel} href={link.href}>
        {link.label}
      </Link>
    </span>
  )

  let groupsNode: React.ReactNode = null
  if (kind === 'guide' && sitemap.length > 0) {
    // Group headings: type-label caps; a linked head takes the › in --role-accent, --size-px-2-5 after it.
    const head = part('label', '--primary12')
    const chevron = (read: Read): React.CSSProperties => ({ color: read('--role-accent') })
    const chevronClass = scope.styles.add({ light: chevron(light), dark: chevron(dark), print: chevron(print) })
    const group = (section: SitemapSection) => (
      <>
        <Heading as={HeadingTag} className={head.className} style={{ ...head.style, margin: 0, textWrap: 'balance' } as React.CSSProperties}>
          {section.href ? (
            <Link kind="nav" list href={section.href}>
              {section.label}
              <Glyph
                name="chevron_right"
                className={chevronClass}
                style={{ ...chevron(light), marginLeft: px(sizePx['2-5']), verticalAlign: 'top', marginTop: px((44 - glyphPx.inline) / 2) }}
              />
            </Link>
          ) : (
            section.label
          )}
        </Heading>
        <div role="list">
          {section.links.map((link) => (
            <div role="listitem" key={link.href + link.label}>
              {anchor(link)}
            </div>
          ))}
        </div>
      </>
    )
    // 2-up, --fgd-space-margin across and --size-px-7 down; one column below 480 px (the sitemap's container).
    const across = sizePx[5]
    const down = sizePx[7]
    const stacked = scope.styles.add({ light: {}, narrow: { display: 'block', width: '100%' } })
    const stackedNext = scope.styles.add({ light: {}, narrow: { display: 'block', width: '100%', paddingTop: px(down) } })
    const hidden = scope.styles.add({ light: {}, narrow: { display: 'none' } })
    const rows: SitemapSection[][] = []
    sitemap.forEach((section, index) => (index % 2 === 0 ? rows.push([section]) : rows[rows.length - 1].push(section)))
    groupsNode = (
      <div role="navigation" aria-label={sitemapLabel}>
        {rows.map((row, index) => (
          <div key={index} style={{ paddingTop: index > 0 ? px(down) : 0 }}>
          <Row style={{ tableLayout: 'fixed' }}>
            <Column className={stacked} valign="top" style={{ padding: 0, verticalAlign: 'top' }}>
              {group(row[0])}
            </Column>
            <Column className={hidden} width={across} style={{ width: px(across), padding: 0, fontSize: 0, lineHeight: 0 }}>
              &nbsp;
            </Column>
            <Column className={row[1] ? stackedNext : hidden} valign="top" style={{ padding: 0, verticalAlign: 'top' }}>
              {row[1] ? group(row[1]) : null}
            </Column>
          </Row>
          </div>
        ))}
      </div>
    )
  }

  // Minimal: one link line, the section heads (or their links), --size-px-5 apart.
  let lineNode: React.ReactNode = null
  if (kind === 'minimal' && sitemap.length > 0) {
    const links = sitemap.flatMap((section) => (section.href ? [{ label: section.label, href: section.href } as SitemapLink] : section.links))
    lineNode = (
      <div role="navigation" aria-label={sitemapLabel}>
        {wrapRow(links.map(anchor), sizePx[5])}
      </div>
    )
  }

  // Legal row: a --border-size-1 --role-rule rule above (a boundary [D173]), type-small at --font-weight-6 in --role-muted; links stacked, © last.
  let legalNode: React.ReactNode = null
  if (legal.length > 0 || copyright != null) {
    const row = part('small', '--role-muted', { fontWeight: 600 })
    const rule = (read: Read): React.CSSProperties => ({ borderTopColor: read('--role-rule') })
    legalNode = (
      <Row>
        <Column
          className={scope.styles.add({ light: rule(light), dark: rule(dark), print: rule(print) })}
          style={{ ...rule(light), padding: 0, paddingTop: px(sizePx[3]), borderTopWidth: px(borderPx[1]), borderTopStyle: 'solid' }}
        >
          <div className={row.className} style={row.style}>
            {legal.length > 0 ? (
              <div role="navigation" aria-label={legalLabel}>
                <div role="list">
                  {legal.map((item) => (
                    <div role="listitem" key={item.href}>
                      <Link kind="nav" muted href={item.href}>
                        {item.label}
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {copyright != null ? (
              <Text className={row.className} style={{ ...row.style, margin: 0, marginTop: legal.length > 0 ? px(sizePx[2]) : 0, textWrap: 'pretty' } as React.CSSProperties}>
                {copyright}
              </Text>
            ) : null}
          </div>
        </Column>
      </Row>
    )
  }

  const colophonNode = colophon != null ? (() => {
    const style = part('small', '--primary12')
    return (
      <Text className={style.className} style={{ ...style.style, margin: 0, textWrap: 'pretty' } as React.CSSProperties}>
        {colophon}
      </Text>
    )
  })() : null

  // The band: --size-px-8-5 above (--size-px-7 under the minimal kind's rule), --size-px-7-5 below.
  const paint = (read: Read): React.CSSProperties => ({
    backgroundColor: read('--role-ground'),
    color: read('--primary12'),
    borderTopColor: read(kind === 'minimal' ? '--role-rule' : '--role-seam'),
    borderBottomColor: read('--role-seam'),
  })
  const blockList = flatten(blocks)

  // The imprint (footer.module.css `.imprint`), print only: the organization, the address, the contact
  // written out, the ©, the colophon, type-small in --primary12, --size-px-1 apart, --size-px-2 under its rule.
  const imprintLines = [
    organization != null ? <div style={{ fontWeight: 700 }}>{organization}</div> : null,
    address != null ? (
      <div>
        {Array.isArray(address)
          ? address.map((line, index) => <React.Fragment key={index}>{index > 0 ? <br /> : null}{line}</React.Fragment>)
          : address}
      </div>
    ) : null,
    contact.length > 0 ? (
      <div>{contact.map((item, index) => [index > 0 ? ' · ' : null, <React.Fragment key={item.value}>{phoneNumber(item.value, scope)}</React.Fragment>])}</div>
    ) : null,
    copyright != null ? <div>{copyright}</div> : null,
    colophon != null ? <div>{colophon}</div> : null,
  ].filter((line) => line != null)
  const imprintRule = (read: Read): React.CSSProperties => ({ borderTopColor: read('--primary12') })
  const imprintType = part('small', '--primary12', { fontStyle: 'normal' })
  const imprint =
    imprintLines.length > 0
      ? printOnly(scope, {
          as: 'div',
          display: 'block',
          // The column as it prints (no margins, the email's width); no tables, which Outlook on Windows would show.
          style: { maxWidth: px(scope.width), margin: '0 auto' },
          children: (
            <div
              className={[imprintType.className, scope.styles.add({ light: imprintRule(light), dark: imprintRule(dark), print: imprintRule(print) })].filter(Boolean).join(' ')}
              style={{ ...imprintType.style, ...imprintRule(light), paddingTop: px(sizePx[2]), borderTopWidth: px(borderPx[1]), borderTopStyle: 'solid', textAlign: 'left' }}
            >
              {imprintLines.map((line, index) => (
                <div key={index} style={{ paddingTop: index > 0 ? px(sizePx[1]) : 0 }}>
                  {line}
                </div>
              ))}
            </div>
          ),
        })
      : null
  // The screen footer drops in print; the band keeps --size-px-3 above the imprint and nothing below.
  const screenOnly = scope.styles.add({ light: {}, print: { display: 'none' } })
  const bandPadding = { paddingTop: px(kind === 'minimal' ? sizePx[7] : sizePx['8-5']), paddingBottom: px(sizePx['7-5']) }

  return (
    <EmailSection
      className={scope.styles.add({ light: paint(light), dark: paint(dark), print: paint(print) })}
      tdClassName={scope.styles.add({ light: bandPadding, print: { paddingTop: px(sizePx[3]), paddingBottom: '0' } })}
      data-ground={ground}
      style={{
        ...paint(light),
        width: '100%',
        borderTopWidth: px(borderPx[1]),
        borderTopStyle: 'solid',
        borderBottomWidth: px(borderPx[1]),
        borderBottomStyle: 'solid',
        ...bandPadding,
      }}
    >
      <ScopeChildren scope={scope}>
        {/* The frame container: the email's column, its parts --size-px-7 apart. */}
        <div className={screenOnly}>
          <Section padding="none" gap={7}>
            {kind === 'guide' && blockList.length > 0 ? (
              // Blocks --size-px-8-5 apart; blocks → main --size-px-10.
              <EmailSection style={{ paddingBottom: px(sizePx[10] - sizePx[7]) }}>
                {blockList.map((block, index) => (
                  <div key={index} style={{ paddingTop: index > 0 ? px(sizePx['8-5']) : 0 }}>
                    {block}
                  </div>
                ))}
              </EmailSection>
            ) : null}
            {kind === 'guide' && brandItems.length > 0 ? (
              // The brand column: --size-px-3 apart.
              <div>
                {brandItems.map((item, index) => (
                  <div key={index} style={{ paddingTop: index > 0 ? px(sizePx[3]) : 0 }}>
                    {item}
                  </div>
                ))}
              </div>
            ) : null}
            {kind === 'minimal' && (brand != null || addressNode != null) ? (
              // The brand, then the address --size-px-3 below.
              <div>
                {brand}
                {addressNode != null ? <div style={{ paddingTop: brand != null ? px(sizePx[3]) : 0 }}>{addressNode}</div> : null}
              </div>
            ) : null}
            {groupsNode}
            {lineNode}
            {legalNode}
            {colophonNode}
          </Section>
        </div>
        {imprint}
      </ScopeChildren>
    </EmailSection>
  )
}

/** Props for FooterBlock: the icon, heading, body and action. */
export interface FooterBlockProps {
  /**
   * The block-tier glyph (36 px) in `--role-accent`: an inventory name, or
   * an element of your own (an Img). Inline SVG, which Gmail and Outlook on
   * Windows drop: decoration only.
   */
  icon?: IconName | React.ReactElement
  /** The heading, `type-itemhead` (an item head, not a section head). */
  heading: React.ReactNode
  /** The heading level. Default `2`. */
  headingLevel?: HeadingLevel
  /** The body, `type-body-ui`. */
  children?: React.ReactNode
  /** The action: an email Button or Link. */
  action?: React.ReactNode
}

/** An action block (§11.13): icon → heading (--size-px-3) → body (--size-px-7) → action (--size-px-7). */
export function FooterBlock(props: FooterBlockProps) {
  const { icon, heading, headingLevel = 2, children, action } = props
  const scope = emailScope(props)
  const part = (role: TypeRole | null, ink: string) => textStyle(scope, resolve(scope), role, ink)
  const head = part('itemhead', '--primary12')
  const body = part('bodyUi', '--primary12')
  const accent = part(null, '--role-accent')

  return (
    <div>
      {icon != null ? (
        <div className={accent.className} style={{ ...accent.style, marginBottom: px(sizePx[3]), fontSize: 0, lineHeight: 0 }}>
          {typeof icon === 'string' ? <Glyph name={icon} tier="block" style={{ display: 'block' }} /> : icon}
        </div>
      ) : null}
      <Heading as={headingTags[headingLevel]} className={head.className} style={{ ...head.style, margin: 0, textWrap: 'balance' } as React.CSSProperties}>
        {heading}
      </Heading>
      {children != null ? (
        <div className={body.className} style={{ ...body.style, marginTop: px(sizePx[7]) }}>
          {children}
        </div>
      ) : null}
      {action != null ? <div style={{ marginTop: px(sizePx[7]) }}>{action}</div> : null}
    </div>
  )
}
