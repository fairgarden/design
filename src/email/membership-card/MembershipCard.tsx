import * as React from 'react'
import { Column, Img, Row } from 'react-email'

import { Link } from '../link/Link'
import { dateFormat, toDate, type PlainDate } from '../../forms/date-field/dates'
import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { painter } from '../../utils/email/painter'
import { portrait } from '../../utils/email/portrait'
import { componentNode, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, radiusPx, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeRoles, typeStyle } from '../../utils/email/type'
import { cleanUrl } from '../../utils/printUrl'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/*
 * membership-card.module.css: a face --size-px-14 (320 px) wide at the ID-1
 * ratio (85.6 × 54 mm), a --border-size-2 edge, --radius-3. The band:
 * --size-px-2 by --size-px-3 of padding, its logo --size-px-5 tall. The
 * body: --size-px-3 of padding; the code --size-px-9 on the front and
 * --size-px-11 on the back.
 */
const width = sizePx[3] * 20
const height = (width * 54) / 85.6
const edge = borderPx[2]
const logoSize = sizePx[5]

/** Props for the email MembershipCard: the organization's band, and the card's parts. */
export interface MembershipCardProps {
  /** The organization's name, in the band. */
  organization: React.ReactNode
  /** Its mark before the name: an image's address, shown --size-px-5 tall. */
  logo?: string
  /** The logo's alternative text. Default: none, since the name follows it. */
  logoAlt?: string
  /** The body: the parts below, in any order. */
  children: React.ReactNode
  /** Primary Radix scale. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the band. Never defaulted. */
  secondary?: RadixScale
}

/** The face's paint: --primary1 under a --primary12 edge. */
const facePaint = (read: Read): React.CSSProperties => ({
  backgroundColor: read('--primary1'),
  color: read('--primary12'),
  borderColor: read('--primary12'),
})

/** Each face of a pair, by the chain of the scope the pair hands it: its fold is at its end (front) or its start (back). */
const folds = new WeakMap<EmailScope['chain'], 'front' | 'back'>()

/**
 * A face: its edge, its fill and its size, with what it holds. In print it is
 * 85.6 × 54 mm at a 0.75 pt edge (the web's print rule), and in a pair the
 * front's end edge is the dashed fold, the back's start edge the same line.
 */
function Face(props: { scope: EmailScope; node: ReturnType<typeof componentNode>; children: React.ReactNode }) {
  const paint = painter(props.scope, props.node)
  const fold = folds.get(props.scope.chain)
  const face = paint((read) => {
    if (read.mode !== 'print') return facePaint(read)
    return {
      ...facePaint(read),
      width: '85.6mm',
      height: '54mm',
      borderWidth: '0.75pt',
      ...(fold === 'front' ? { borderRightStyle: 'dashed', borderTopRightRadius: '0', borderBottomRightRadius: '0' } : null),
      ...(fold === 'back' ? { borderLeftWidth: '0', borderTopLeftRadius: '0', borderBottomLeftRadius: '0' } : null),
    }
    // A column narrower than the card (a field on a phone) narrows it, as the web's face does.
  }, { width: '100%', maxWidth: px(width) })
  return (
    <table
      role="presentation"
      cellPadding={0}
      cellSpacing={0}
      data-card-face=""
      className={face.className}
      style={{
        ...face.style,
        width: px(width),
        maxWidth: '100%',
        height: px(height),
        borderWidth: px(edge),
        borderStyle: 'solid',
        borderRadius: px(radiusPx[3]),
        borderCollapse: 'separate',
        overflow: 'hidden',
      }}
    >
      <tbody>{props.children}</tbody>
    </table>
  )
}

/** The parts a face places by kind, in whatever order they come. */
function sort(children: React.ReactNode) {
  const parts = { photo: [] as React.ReactNode[], code: [] as React.ReactNode[], main: [] as React.ReactNode[] }
  React.Children.toArray(children).forEach((child) => {
    if (React.isValidElement(child) && child.type === MembershipCardPhoto) parts.photo.push(child)
    else if (React.isValidElement(child) && child.type === MembershipCardCode) parts.code.push(child)
    else parts.main.push(child)
  })
  return parts
}

/** Each face's side, by the chain of the scope it hands its parts. */
const sides = new WeakMap<EmailScope['chain'], 'front' | 'back'>()

/**
 * Membership Card (§12.27) in email: the card in the welcome or renewal
 * notice, to show at the door or print. A face 320 px wide at the bank
 * card's proportions, the organization's band over the body, which places
 * its parts as the web's grid does: the photo at the start, the name over
 * the facts, the code at the end. In print it is 85.6 × 54 mm, ready to cut
 * out.
 *
 * What differs: the photo and the code are images (`src`), since email
 * shows no SVG: render the QR code as a PNG at the app's address, or attach
 * it and link it by `cid:`. Mail clients block `data:` images.
 */
export function MembershipCard(props: MembershipCardProps) {
  const { organization, logo, logoAlt = '', children, primary, secondary } = props
  const scope = emailScope(props)
  const node = componentNode(scope, { primary, secondary })
  const inner: EmailScope = { ...scope, chain: [...scope.chain, node] }
  sides.set(inner.chain, 'front')
  const paint = painter(scope, node)
  const band = paint((read) => ({
    ...typeStyle('label', read),
    backgroundColor: read('--role-pill'),
    // Printed in black and white the band stays solid (black), its words knocked out in the paper's white, as on the web.
    color: read(read.mode === 'print' ? '--role-ground' : '--role-solid-label'),
    borderBottomColor: read('--primary12'),
    WebkitPrintColorAdjust: 'exact',
    printColorAdjust: 'exact',
  }) as React.CSSProperties)
  const labelLine = typeRoles.label.size.wide * typeRoles.label.leading
  const bandHeight = 2 * sizePx[2] + Math.max(logo != null ? logoSize : 0, labelLine)
  const parts = sort(children)
  return (
    <Face scope={scope} node={node}>
      <tr>
        <td
          className={band.className}
          style={{
            ...band.style,
            height: px(bandHeight - 2 * sizePx[2]),
            padding: `${px(sizePx[2])} ${px(sizePx[3])}`,
            borderBottomWidth: px(edge),
            borderBottomStyle: 'solid',
            borderRadius: `${px(radiusPx[3] - edge)} ${px(radiusPx[3] - edge)} 0 0`,
            verticalAlign: 'middle',
          }}
        >
          {logo != null ? (
            <Img src={logo} alt={logoAlt} height={logoSize} style={{ display: 'inline-block', height: px(logoSize), width: 'auto', verticalAlign: 'middle', marginRight: px(sizePx[2]) }} />
          ) : null}
          <span style={{ verticalAlign: 'middle' }}>{organization}</span>
        </td>
      </tr>
      <tr>
        <td style={{ padding: px(sizePx[3]), verticalAlign: 'middle' }}>
          <ScopeChildren scope={inner}>
            <Body parts={parts} />
          </ScopeChildren>
        </td>
      </tr>
    </Face>
  )
}

/** A face's body: photo, the name over the facts, code; on the back, the code at the start and the rest beside it. */
function Body({ parts, back = false }: { parts: ReturnType<typeof sort>; back?: boolean }) {
  const main = <>{parts.main}</>
  if (back) {
    return (
      <Row>
        {parts.code.length > 0 ? <Column style={{ width: '1%', verticalAlign: 'middle', paddingRight: px(sizePx[3]) }}>{parts.code}</Column> : null}
        <Column style={{ verticalAlign: 'middle' }}>{main}</Column>
      </Row>
    )
  }
  return (
    <Row>
      {parts.photo.length > 0 ? <Column style={{ width: '1%', verticalAlign: 'middle', paddingRight: px(sizePx[3]) }}>{parts.photo}</Column> : null}
      <Column style={{ verticalAlign: 'middle' }}>{main}</Column>
      {parts.code.length > 0 ? <Column style={{ width: '1%', verticalAlign: 'middle', paddingLeft: px(sizePx[3]) }}>{parts.code}</Column> : null}
    </Row>
  )
}

/** Props for the email MembershipCardBack: its parts, and the color axes. */
export interface MembershipCardBackProps {
  /** The face: a `MembershipCardCode` and a `MembershipCardLink`, and anything else to say there. */
  children: React.ReactNode
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale. Never defaulted. */
  secondary?: RadixScale
}

/** A card's back: the code at its start, 120 px square, its parts beside it. */
export function MembershipCardBack(props: MembershipCardBackProps) {
  const { children, primary, secondary } = props
  const scope = emailScope(props)
  const node = componentNode(scope, { primary, secondary })
  const inner: EmailScope = { ...scope, chain: [...scope.chain, node] }
  sides.set(inner.chain, 'back')
  return (
    <Face scope={scope} node={node}>
      <tr>
        <td style={{ padding: px(sizePx[3]), verticalAlign: 'middle' }}>
          <ScopeChildren scope={inner}>
            <Body parts={sort(children)} back />
          </ScopeChildren>
        </td>
      </tr>
    </Face>
  )
}

/** Props for the email MembershipCardSides: the two faces. */
export interface MembershipCardSidesProps {
  /** The front, a `MembershipCard`, then the back, a `MembershipCardBack`. */
  children: React.ReactNode
}

/**
 * A two-sided card (§12.27) in email: the front above the back, --size-px-4
 * apart (an email column never fits both side by side at their size). In
 * print, where the client keeps print styles, they sit side by side,
 * joined at a dashed fold line, to cut out and fold as on the web.
 */
export function MembershipCardSides(props: MembershipCardSidesProps) {
  const scope = emailScope(props)
  const faces = React.Children.toArray(props.children)
  // In print, side by side with nothing between them: the pair is one strip to cut out.
  const side = scope.styles.add({ light: {}, print: { display: 'inline-block', verticalAlign: 'top', paddingTop: '0' } })
  return (
    <div role="group" style={{ whiteSpace: 'nowrap' }}>
      {faces.map((face, index) => {
        const at: EmailScope = { ...scope, chain: [...scope.chain] }
        folds.set(at.chain, index === 0 ? 'front' : 'back')
        return (
          <div key={index} className={side} style={{ whiteSpace: 'normal', ...(index > 0 ? { paddingTop: px(sizePx[4]) } : null) }}>
            <ScopeChildren scope={at}>{face}</ScopeChildren>
          </div>
        )
      })}
    </div>
  )
}

/** Props for a photo: the member's portrait, or their initials. */
export interface MembershipCardPhotoProps {
  /** The photo's address. */
  src?: string
  /** Its alternative text. Default: none, as the name is beside it. */
  alt?: string
  /** Initials, without a photo. */
  children?: React.ReactNode
}

/** The member's photo: a 40 px portrait (the Avatar's `md`), at the body's start. */
export function MembershipCardPhoto(props: MembershipCardPhotoProps) {
  const scope = emailScope(props)
  return portrait(scope, componentNode(scope), { src: props.src, alt: props.alt, size: 'md', children: props.children })
}

/** Props for a card's text part. */
export interface MembershipCardTextProps {
  children?: React.ReactNode
}

/** The member's name: the UI type, a step heavier. */
export function MembershipCardName(props: MembershipCardTextProps) {
  const scope = emailScope(props)
  const paint = painter(scope)
  const name = paint(
    (read) => ({ ...typeStyle('bodyUi', read), fontWeight: 700, color: read('--primary12'), margin: 0, overflowWrap: 'anywhere' }) as React.CSSProperties,
    typeNarrow('bodyUi', paint.light)
  )
  return (
    <div style={{ paddingBottom: px(sizePx[1]) }}>
      <p className={name.className} style={name.style}>
        {props.children}
      </p>
    </div>
  )
}

/** The card's facts: `MembershipCardFact`s, wrapping in a row. */
export function MembershipCardFacts(props: MembershipCardTextProps) {
  return (
    <div style={{ marginBottom: px(-sizePx[1]) }}>
      {React.Children.toArray(props.children).map((fact, index) => (
        <div key={index} style={{ display: 'inline-block', verticalAlign: 'top', marginRight: px(sizePx[3]), marginBottom: px(sizePx[1]) }}>
          {fact}
        </div>
      ))}
    </div>
  )
}

/** Props for a fact: its name, and its value or a date. */
export interface MembershipCardFactProps {
  /** Its name: "Member no.". */
  label: React.ReactNode
  children?: React.ReactNode
  /** A date, `YYYY-MM-DD`, in the email's locale and the medium style, instead of children. */
  date?: PlainDate
}

/** One fact: its name in caps over its value in the data type. */
export function MembershipCardFact(props: MembershipCardFactProps) {
  const scope = emailScope(props)
  const paint = painter(scope)
  const label = paint((read) => ({ ...typeStyle('label', read), color: read('--role-muted'), margin: 0 }), typeNarrow('label', paint.light))
  const value = paint((read) => ({ ...typeStyle('data', read), color: read('--primary12'), margin: 0 }), typeNarrow('data', paint.light))
  return (
    <>
      <p className={label.className} style={label.style}>
        {props.label}
      </p>
      <p className={value.className} style={value.style}>
        {props.date != null ? dateFormat(scope.lang ?? 'en', { dateStyle: 'medium' }).format(toDate(props.date)) : props.children}
      </p>
    </>
  )
}

/** Props for the code: its image. */
export interface MembershipCardCodeProps {
  /** The QR code as an image's address (PNG): never SVG or a `data:` address, which mail clients drop. */
  src: string
  /** What it is: "Check-in code". */
  alt: string
}

/** The code to scan: 64 px square on the front, 120 px on the back. */
export function MembershipCardCode(props: MembershipCardCodeProps) {
  const scope = emailScope(props)
  const size = sides.get(scope.chain) === 'back' ? sizePx[11] : sizePx[9]
  return <Img src={props.src} alt={props.alt} width={size} height={size} style={{ display: 'block', width: px(size), height: px(size) }} />
}

/** Props for the code's address. */
export interface MembershipCardLinkProps {
  /** The address the code holds. */
  href: string
  /** The words before it: "Can't scan? Go to". */
  label?: React.ReactNode
  /** The address as shown. Default: `href` without its protocol, `www.` or trailing slash. */
  children?: React.ReactNode
}

/** The code's address written out, a link on screen and the address in print. */
export function MembershipCardLink(props: MembershipCardLinkProps) {
  const scope = emailScope(props)
  const paint = painter(scope)
  const label = paint((read) => ({ ...typeStyle('label', read), color: read('--role-muted'), margin: 0 }), typeNarrow('label', paint.light))
  const url = paint(
    (read) => ({ ...typeStyle('data', read), color: read('--primary12'), margin: 0, overflowWrap: 'anywhere' }) as React.CSSProperties,
    typeNarrow('data', paint.light)
  )
  return (
    <>
      {props.label != null ? (
        <div style={{ paddingBottom: px(sizePx[1]) }}>
          <p className={label.className} style={label.style}>
            {props.label}
          </p>
        </div>
      ) : null}
      <p className={url.className} style={url.style}>
        <Link href={props.href}>{props.children ?? cleanUrl(props.href) ?? props.href}</Link>
      </p>
    </>
  )
}
