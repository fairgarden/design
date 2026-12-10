import * as React from 'react'
import { Column, Heading, Row, Section, Text as EmailText } from 'react-email'

import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { componentNode, groundEmailScope, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, fluid, NARROW_MEDIA, px, radiusPx, sizePx, spaceMargin, type Responsive } from '../../utils/email/tokens'
import { typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { CardTitleLink, type CardTitleLinkProps } from '../card/Card'
import { Image } from '../image/Image'

/*
 * Profile & Team (§12.15) in email: people and organizations (the person
 * who signs an email, a coordinator to write to, a board), in the web
 * Profile's builds, parts, type and inks, laid out with tables. The Profile
 * hands its parts its scope, and they read its kind from it, since email
 * components have no context. Every ink is --primary12.
 *
 * Geometry restates profile.module.css at the email's widths, where the
 * profile's container is the column: 552 px, and 328 px below 480 px
 * (under the 360 px container threshold, where the bio row stacks and the
 * team goes 1-up).
 *
 * In print (profile.module.css, avatar.module.css) the profile is kept
 * whole on a page, the portrait's ring drops to --border-size-1, photos
 * print grayscale (team photos at most --fgd-print-figure-max tall) and the
 * initials print black on white.
 */

/** The four profile builds (§12.15). */
export type ProfileKind = 'byline' | 'author' | 'bio' | 'team'

interface ProfileState {
  kind: ProfileKind
  primary?: PrimaryScale
  secondary?: RadixScale
}

/** The profile each part sits in, by the scope the Profile hands its parts. */
const profiles = new WeakMap<EmailScope, ProfileState>()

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

function isPart(child: React.ReactNode, part: React.ElementType): boolean {
  return React.isValidElement(child) && child.type === part
}

/** reset.css: paragraphs avoid a lone last word, headings balance; long words break. */
const pretty = { textWrap: 'pretty', overflowWrap: 'break-word' } as React.CSSProperties
const balanced = { textWrap: 'balance', overflowWrap: 'break-word' } as React.CSSProperties

/** A text part's class and inline style: its role and ink in each mode, its narrow size. */
function textPart(scope: EmailScope, role: TypeRole, extra: React.CSSProperties = {}) {
  const { light, dark, print } = resolve(scope)
  const paint = (read: Read): React.CSSProperties => ({ ...typeStyle(role, read), ...extra, color: read('--primary12') })
  return {
    className: scope.styles.add({ light: paint(light), dark: paint(dark), print: paint(print), narrow: typeNarrow(role) }),
    style: paint(light),
  }
}

/*
 * Gaps (profile.module.css), in px: the byline's --size-px-2; the author
 * block's and bio row's --size-px-5; the details' --size-px-2-5; the links'
 * --size-px-2 down and --size-px-2-5 across; the team's --size-px-7 rows and
 * --profile-gap (--fgd-space-margin) columns; a member's --size-px-2, and
 * --size-px-1 more under its photo.
 */
const bylineGap = sizePx[2]
const blockGap = sizePx[5]
const detailsGap = sizePx['2-5']
const linksGap = { row: sizePx[2], column: sizePx['2-5'] }
const teamGap = { row: sizePx[7], column: spaceMargin.wide }
const memberGap = sizePx[2]
const photoAfter = sizePx[1]

/**
 * The space above a stacked item: `gap`, less the links' own row gap, which
 * their first line carries (each link is an inline block that far below
 * the line above, so the list wraps as the web's flex row does).
 */
function above(child: React.ReactNode, gap: number): number {
  return isPart(child, ProfileLinks) ? Math.max(0, gap - linksGap.row) : gap
}

/** Props for Profile: the kind, the color axes and the parts. */
export interface ProfileProps {
  /**
   * Required. `byline`: one line, a 32 px portrait, "By Name" and the date
   * after a "·". `author`: the end-of-email block, portrait → name →
   * description, stacked. `bio`: the 64 px portrait beside the details
   * (name, role, bio, links), stacked below 480 px. `team`: a grid of
   * square photos with names and roles, 2-up, 1-up below 480 px.
   */
  kind: ProfileKind
  /** Primary Radix scale: rings, frames, initials and text. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: only the name-link and contact-link underlines (`--role-accent`). Never defaulted. */
  secondary?: RadixScale
  /** The parts: see Profile. */
  children?: React.ReactNode
}

/**
 * The profile (§12.15) in email. A byline holds `ProfilePortrait`,
 * `ProfileName` and `ProfileDate`; an author block `ProfilePortrait`,
 * `ProfileName`, `ProfileBio`; a bio row `ProfilePortrait` and
 * `ProfileDetails` (name, role, bio, links); a team `ProfileTeam` of
 * `ProfileMember`s, each with a `ProfileTeamPhoto`, `ProfileName` and
 * `ProfileRole`. Use real portraits or initials; never overlay names on
 * photos, never dim former members.
 *
 * What differs from the web: the name link's hit area doesn't stretch over
 * the profile (only the name is a link), and there is no focus ring. The
 * byline stays on one row, its cells wrapping their own text, where the
 * web's wraps its items. The bio row sets its portrait beside the details
 * at 600 px and stacks below 480 px, as the web's does in a container
 * narrower than 360 px, wherever it sits (an email can't query its
 * container); its portrait stays 64 px (the web's steps to 128 px in a
 * container of 768 px, wider than an email). The team is 2-up at 600 px
 * and 1-up below 480 px; it prints 2-up, where the web's prints 3-up.
 * The web's `render` and the `div` props are not taken.
 */
export function Profile(props: ProfileProps) {
  const { kind, primary, secondary, children } = props
  const scope = emailScope(props)
  const inner: EmailScope = { ...scope, chain: [...scope.chain, componentNode(scope, { primary, secondary })] }
  profiles.set(inner, { kind, primary, secondary })
  const { light, dark, print } = resolve(inner)
  const ink = (read: Read): React.CSSProperties => ({ color: read('--primary12') })
  // A profile is kept whole in print; a team's members are, each.
  const className = scope.styles.add({
    light: ink(light),
    dark: ink(dark),
    print: { ...ink(print), ...(kind === 'team' ? null : { breakInside: 'avoid' }) },
  })
  const items = flatten(children)
  const root = (content: React.ReactNode) => (
    <Section className={className} style={{ ...ink(light), width: '100%' }}>
      <ScopeChildren scope={inner}>{content}</ScopeChildren>
    </Section>
  )

  if (kind === 'byline') {
    // Portrait · "By Name" · date, each centred on the row, --size-px-2 apart.
    return root(
      <Row width={undefined} align={undefined} style={{ width: 'auto' }}>
        {items.map((child, index) => (
          <Column key={index} valign="middle" style={{ padding: 0, paddingLeft: index > 0 ? px(bylineGap) : 0, verticalAlign: 'middle' }}>
            {child}
          </Column>
        ))}
      </Row>
    )
  }

  if (kind === 'author') {
    // Portrait → --size-px-5 → name → --size-px-5 → description, from the start edge.
    return root(
      items.map((child, index) => (
        <Section key={index} style={{ paddingTop: px(index > 0 ? above(child, blockGap) : 0) }}>
          {child}
        </Section>
      ))
    )
  }

  if (kind === 'bio') {
    // The portrait at the start, the details beside it after --size-px-5; stacked below 480 px.
    const portraits = items.filter((child) => isPart(child, ProfilePortrait))
    const rest = items.filter((child) => !isPart(child, ProfilePortrait))
    const first = scope.styles.add({ light: {}, narrow: { display: 'block', width: 'auto' } })
    const second = scope.styles.add({
      light: {},
      narrow: { display: 'block', width: '100%', paddingLeft: '0', paddingTop: portraits.length > 0 ? px(blockGap) : '0' },
    })
    return root(
      <Row>
        {portraits.length > 0 ? (
          <Column className={first} style={{ padding: 0, verticalAlign: 'top' }}>
            {portraits}
          </Column>
        ) : null}
        <Column
          className={second}
          width="100%"
          style={{ width: '100%', padding: 0, paddingLeft: portraits.length > 0 ? px(blockGap) : 0, verticalAlign: 'top' }}
        >
          {rest}
        </Column>
      </Row>
    )
  }

  // The team: the root hosts the grid.
  return root(items)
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

/** The portrait's size per kind (§12.15 Tokens): byline sm, author md, bio and team lg. */
const kindSizes: Record<ProfileKind, PortraitSize> = { byline: 'sm', author: 'md', bio: 'lg', team: 'lg' }

/** Props for ProfilePortrait: the photo or the initials, the size and the color axes. */
export interface ProfilePortraitProps {
  /** The photo: an absolute URL, square at the source, cropped to the circle. */
  src?: string
  /** The photo's alt text, shown in the ring where images are blocked. Default empty: the name is beside it. */
  alt?: string
  /** `xs` 24, `sm` 32, `md` 40, `lg` 64, `xl` 128 px. Default: the kind's (byline sm, author md, bio and team lg). */
  size?: PortraitSize
  /** Primary Radix scale: the ring and the initials. Default: the profile's. */
  primary?: PrimaryScale
  /** Secondary Radix scale, accepted for the shared contract. Default: the profile's. */
  secondary?: RadixScale
  /**
   * 1–2 initials, shown when there is no `src`: an email can't swap them in
   * when a photo fails, as the web's AvatarFallback does.
   */
  children?: React.ReactNode
}

/**
 * The portrait: an Avatar (§10.12) sized by the kind (byline 32 px, author
 * 40 px, bio 64 px), with its ring, taking the profile's `primary` and
 * `secondary` unless given its own. A photo (`src`), set through the email
 * Image with `radius="round"`, or the initials face: `--primary1` with
 * `--primary12` caps in the UI sans at weight 700, a nested white face
 * [D144]. Blocked, a photo keeps its ring and size. Outlook on Windows
 * draws it square. In print the ring is `--border-size-1` and the photo
 * grayscale.
 */
export function ProfilePortrait(props: ProfilePortraitProps) {
  const { src, alt = '', children } = props
  const scope = emailScope(props)
  const profile = profiles.get(scope)
  const size = props.size ?? kindSizes[profile?.kind ?? 'author']
  const avatar = componentNode(scope, { primary: props.primary ?? profile?.primary, secondary: props.secondary ?? profile?.secondary })
  const { light, dark, print } = resolve(scope, avatar)
  const spec = portraits[size]
  const inner = spec.size - 2 * spec.ring
  // In print the ring is --border-size-1 and the frame keeps its diameter, so what it holds grows.
  const printInner = spec.size - 2 * borderPx[1]
  const ring = (read: Read): React.CSSProperties => ({ borderColor: read(spec.ring > 1 ? '--primary12' : '--role-rule') })
  const frameClass = scope.styles.add({
    light: ring(light),
    dark: ring(dark),
    print: { ...ring(print), borderWidth: px(borderPx[1]), width: px(printInner), height: px(printInner), filter: 'grayscale(1)' },
  })
  const frame: React.CSSProperties = {
    ...ring(light),
    display: 'block',
    width: px(inner),
    height: px(inner),
    borderWidth: px(spec.ring),
    borderStyle: 'solid',
    borderRadius: '50%',
    margin: 0,
    overflow: 'hidden',
  }

  if (src) {
    if (frameClass && printInner !== inner) {
      scope.styles.addRaw('print', `${frameClass} img`, `@media print{.${frameClass} img{width:${px(printInner)} !important;height:${px(printInner)} !important}}`)
    }
    return (
      <div className={frameClass} style={frame}>
        <ScopeChildren scope={{ ...scope, chain: [...scope.chain, avatar] }}>
          <Image src={src} alt={alt} width={inner} height={inner} radius="round" />
        </ScopeChildren>
      </div>
    )
  }

  // The initials face: --primary1 with --primary12 caps, a nested white face [D144].
  const face = resolve(groundEmailScope({ ...scope, chain: [...scope.chain, avatar] }, { preset: 'white', kind: 'face' }).scope)
  const initials = (read: Read): React.CSSProperties => ({
    backgroundColor: read('--primary1'),
    color: read('--primary12'),
    fontFamily: read('--fgd-font-ui'),
  })
  return (
    <div className={frameClass} style={frame}>
      <div
        className={scope.styles.add({
          light: initials(face.light),
          dark: initials(face.dark),
          print: { ...initials(face.print), width: px(printInner), height: px(printInner), lineHeight: px(printInner) },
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

/** Props for ProfileDetails: the bio row's text parts. */
export interface ProfileDetailsProps {
  /** `ProfileName`, `ProfileRole`, `ProfileBio`, `ProfileLinks`, in order. */
  children?: React.ReactNode
}

/** The bio row's text column beside the portrait: name, role, bio and links, `--size-px-2-5` apart. */
export function ProfileDetails(props: ProfileDetailsProps) {
  const items = flatten(props.children)
  return (
    <>
      {items.map((child, index) => (
        <Section key={index} style={{ paddingTop: px(index > 0 ? above(child, detailsGap) : 0) }}>
          {child}
        </Section>
      ))}
    </>
  )
}

type NameElement = 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span' | 'div'

/** Props for ProfileName: the element and the name. */
export interface ProfileNameProps {
  /** The element instead of the `<h3>` (`<span>` in a byline): `h2` to fit the outline, or `p`. */
  as?: NameElement
  /** The web's way to name the element (`<h2 />`); only its tag is used. Prefer `as`. */
  render?: React.ReactElement
  /** The name, "By Name" in a byline; wrap a `ProfileNameLink` inside to link the profile. */
  children?: React.ReactNode
}

/**
 * The name in `--primary12`: `type-itemhead` for the author block, bio row
 * and team, `type-body-ui` at `--font-weight-6` in a byline ("By Name").
 * Renders `<h3>`, or `<span>` in a byline.
 */
export function ProfileName(props: ProfileNameProps) {
  const { as, render, children } = props
  const scope = emailScope(props)
  const byline = profiles.get(scope)?.kind === 'byline'
  const part = byline ? textPart(scope, 'bodyUi', { fontWeight: 600 }) : textPart(scope, 'itemhead')
  const tag = as ?? (typeof render?.type === 'string' ? (render.type as NameElement) : byline ? 'span' : 'h3')
  // A flex item on the web, so a block of its own here, its line its own.
  const style: React.CSSProperties = { ...part.style, display: 'block', margin: 0 }
  if (/^h[2-6]$/.test(tag)) {
    return (
      <Heading as={tag as 'h2'} className={part.className} style={{ ...style, ...balanced }}>
        {children}
      </Heading>
    )
  }
  if (tag === 'p') {
    return (
      <EmailText className={part.className} style={{ ...style, ...pretty, marginTop: 0, marginBottom: 0 }}>
        {children}
      </EmailText>
    )
  }
  const Element = tag === 'div' ? 'div' : 'span'
  return (
    <Element className={part.className} style={{ ...style, overflowWrap: 'break-word' }}>
      {children}
    </Element>
  )
}

/** Props for ProfileNameLink: the anchor and the color axes of the web title Link. */
export type ProfileNameLinkProps = CardTitleLinkProps

/**
 * The profile's one link, inside `ProfileName`: a §9.3 title Link, as the
 * email Card's title link is. No rest underline; hover takes
 * `--role-link-hover` and the `--role-accent` underline where the client
 * supports hover. Its hit area is the name only. In print it is followed
 * by its URL.
 */
export function ProfileNameLink(props: ProfileNameLinkProps) {
  return <CardTitleLink {...props} />
}

/** Props for ProfileRole: the role or affiliation. */
export interface ProfileRoleProps {
  children?: React.ReactNode
}

/** Role or affiliation: `type-label` caps in `--primary12`. Former members say so in words ("Former board chair"); never dim them. */
export function ProfileRole(props: ProfileRoleProps) {
  const scope = emailScope(props)
  const part = textPart(scope, 'label')
  return (
    <EmailText className={part.className} style={{ ...part.style, ...pretty, margin: 0, marginTop: 0, marginBottom: 0 }}>
      {props.children}
    </EmailText>
  )
}

/** Props for ProfileBio: the description. */
export interface ProfileBioProps {
  children?: React.ReactNode
}

/** A short bio or description, 3–5 lines of `type-body-ui` in `--primary12`; prints in full. */
export function ProfileBio(props: ProfileBioProps) {
  const scope = emailScope(props)
  const part = textPart(scope, 'bodyUi')
  return (
    <div className={part.className} style={{ ...part.style, ...pretty, margin: 0 }}>
      {props.children}
    </div>
  )
}

/** Props for ProfileLinks: the links. */
export interface ProfileLinksProps {
  /**
   * Text links (email `Link`s: an email address, a phone number, a page),
   * each a child, or each in an `<li>` as on the web. Write handles and
   * addresses as text: icon-only links have no email equivalent.
   */
  children?: React.ReactNode
}

/**
 * Social and contact links, a `ul` of `li > Link`: text links with the
 * `--role-accent` underline, `--size-px-2-5` apart, wrapping `--size-px-2`
 * apart as the web's flex row does. In print each prints its URL, as the
 * email Link does (a `mailto:` or `tel:` link's text is its address).
 */
export function ProfileLinks(props: ProfileLinksProps) {
  const items = flatten(props.children).map((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) && child.type === 'li' ? child.props.children : child
  )
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
      {items.map((child, index) => (
        <li
          key={index}
          style={{
            display: 'inline-block',
            margin: 0,
            marginTop: px(linksGap.row),
            marginRight: index < items.length - 1 ? px(linksGap.column) : 0,
            padding: 0,
            verticalAlign: 'top',
          }}
        >
          {child}
        </li>
      ))}
    </ul>
  )
}

/** Props for ProfileDate: the date and its machine-readable form. */
export interface ProfileDateProps {
  /** The `time` element's `dateTime`: `2026-05-12`. */
  dateTime?: string
  children?: React.ReactNode
}

/** The byline date, after a "·" separator: `type-caption` in `--primary12`, on one line. Pass `dateTime`. */
export function ProfileDate(props: ProfileDateProps) {
  const { dateTime, children } = props
  const scope = emailScope(props)
  const byline = profiles.get(scope)?.kind === 'byline'
  const part = textPart(scope, 'caption')
  // The separator is the web's `::before`, which an email client may not draw: text of its own, before the time.
  return (
    <div className={part.className} style={{ ...part.style, margin: 0, whiteSpace: 'nowrap' }}>
      {byline ? (
        <span aria-hidden="true" style={{ marginRight: px(sizePx[2]) }}>
          {'·'}
        </span>
      ) : null}
      <time dateTime={dateTime}>{children}</time>
    </div>
  )
}

/** Props for ProfileTeam: the members. */
export interface ProfileTeamProps {
  /** `ProfileMember`s. */
  children?: React.ReactNode
}

/**
 * The team grid: 2-up at 600 px (`--size-px-7` between rows,
 * `--fgd-space-margin` between columns), 1-up below 480 px, as the web's is
 * in a container from 360 px and below it. Outlook on Windows keeps the
 * 2-up rows. Prints 2-up.
 */
export function ProfileTeam(props: ProfileTeamProps) {
  const scope = emailScope(props)
  const members = flatten(props.children)
  const rows: React.ReactNode[][] = []
  for (let index = 0; index < members.length; index += 2) rows.push(members.slice(index, index + 2))
  const narrowCell = { display: 'block', width: '100%' }
  const first = scope.styles.add({ light: {}, narrow: narrowCell })
  const next = scope.styles.add({ light: {}, narrow: { ...narrowCell, paddingTop: px(teamGap.row) } })
  const hidden = scope.styles.add({ light: {}, narrow: { display: 'none' } })
  return (
    <>
      {rows.map((cells, rowIndex) => {
        const row = (
          <Row key={rowIndex} style={{ width: '100%', tableLayout: 'fixed' }}>
            <Column className={first} valign="top" style={{ padding: 0, verticalAlign: 'top' }}>
              {cells[0]}
            </Column>
            <Column className={hidden} width={teamGap.column} style={{ width: px(teamGap.column), padding: 0, fontSize: 0, lineHeight: 0 }}>
              &nbsp;
            </Column>
            <Column className={cells[1] != null ? next : hidden} valign="top" style={{ padding: 0, verticalAlign: 'top' }}>
              {cells[1] ?? null}
            </Column>
          </Row>
        )
        return rowIndex === 0 ? (
          row
        ) : (
          <Section key={rowIndex} style={{ paddingTop: px(teamGap.row) }}>
            {row}
          </Section>
        )
      })}
    </>
  )
}

/** Props for ProfileMember: one member's parts. */
export interface ProfileMemberProps {
  /** `ProfileTeamPhoto`, `ProfileName`, `ProfileRole`. */
  children?: React.ReactNode
}

/** One team member: photo → name → role, `--size-px-2` apart (`--size-px-1` more under the photo). Kept whole in print. */
export function ProfileMember(props: ProfileMemberProps) {
  const scope = emailScope(props)
  const items = flatten(props.children)
  const whole = scope.styles.add({ light: {}, print: { breakInside: 'avoid' } })
  return (
    <Section className={whole}>
      {items.map((child, index) => (
        <Section
          key={index}
          style={{ paddingTop: px(index === 0 ? 0 : above(child, memberGap) + (isPart(items[index - 1], ProfileTeamPhoto) ? photoAfter : 0)) }}
        >
          {child}
        </Section>
      ))}
    </Section>
  )
}

/** Props for ProfileTeamPhoto: the photo. */
export interface ProfileTeamPhotoProps {
  /** The photo, at an absolute URL, square at the source. */
  src: string
  /** What it shows; `''` when the name follows. */
  alt: string
  /**
   * Its width in px in the 2-up row, the size Outlook on Windows shows it
   * at (262 in a 600 px email: the cell less its frame); below 480 px it
   * fills the 1-up cell.
   */
  width: number
  /** Its height in px at that width: the same, square. */
  height: number
}

/** `--fgd-print-figure-max`: a printed team photo's greatest height. */
const printFigureMax = '100mm'

/**
 * A team member's photo: the email Image, square at the cell's full width,
 * framed in a `--border-size-1` `--role-hairline` line with `--radius-2-25`
 * (the species-card frame). Blocked, its frame holds its alt text. In print
 * it is grayscale, at most `--fgd-print-figure-max` tall.
 */
export function ProfileTeamPhoto(props: ProfileTeamPhotoProps) {
  const { src, alt, width, height } = props
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope)
  const edge = (read: Read): React.CSSProperties => ({ borderColor: read('--role-hairline') })
  const frame = scope.styles.add({ light: edge(light), dark: edge(dark), print: { ...edge(print), filter: 'grayscale(1)' } })
  if (frame) {
    // On a phone the 1-up cell is wider than the 2-up photo: it fills the cell.
    scope.styles.addRaw('base', `${frame} img`, `@media ${NARROW_MEDIA}{.${frame} img{max-width:100% !important}}`)
    scope.styles.addRaw('print', `${frame} img`, `@media print{.${frame} img{max-height:${printFigureMax} !important;object-fit:cover !important}}`)
  }
  return (
    <div
      className={frame}
      style={{
        ...edge(light),
        borderWidth: px(borderPx[1]),
        borderStyle: 'solid',
        borderRadius: px(radiusPx['2-25']),
        overflow: 'hidden',
      }}
    >
      <Image src={src} alt={alt} width={width} height={height} fill />
    </div>
  )
}
