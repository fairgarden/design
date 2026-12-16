'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Link } from '../../actions/link'
import { dateFormat, toDate, type PlainDate } from '../../forms/date-field/dates'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { cleanUrl } from '../../utils/printUrl'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './membership-card.module.css'

/*
 * Membership Card (§12.27) [D234]: a member's card, on screen and printed
 * at wallet size (85.6 × 54 mm, the ID-1 card). The card is the
 * organization's band and a body composed of parts in any order:
 * `MembershipCardPhoto`, `MembershipCardName`, `MembershipCardFacts` of
 * `MembershipCardFact`s, and `MembershipCardCode`, the app's QR code for
 * check-in, which this card only places. An opaque face with a
 * --border-size-2 ink edge (P1).
 *
 * Two-sided [D239]: `MembershipCardSides` holds the front (a
 * `MembershipCard`) and a `MembershipCardBack`, the code at its start and
 * `MembershipCardLink` beside it, the same address written out for whoever
 * can't scan it. On screen the faces sit side by side, one above the other
 * where both don't fit; in print they join at a dashed fold line, so the
 * pair cut out and folded is one two-sided card.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: membership-card.module.css; CVA function `membershipCard`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static.
 * - Parts: base, top, logo, organization, body, photo, name, facts, fact,
 *   factLabel, factValue, code; back (the back face), link, linkLabel,
 *   linkUrl; sides (the pair).
 * - Container: none; the card keeps its ratio, at most 320 px wide (about
 *   its true size). The pair wraps: a face to a line below 660 px.
 */
export const membershipCard = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof membershipCard>

/** Props for MembershipCard: the organization's band, and the card's parts. */
export type MembershipCardProps = {
  /** The organization's name, in the band. */
  organization: React.ReactNode
  /** Its mark, before the name. */
  logo?: React.ReactNode
  /** The body: the parts below, in any order. */
  children: React.ReactNode
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale: the band. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/** A member's card, printed at wallet size (§12.27). */
export function MembershipCard(props: MembershipCardProps) {
  const { organization, logo, children, primary, secondary, className } = props
  const scope = useScopeAttributes()
  return (
    <section {...scope} className={membershipCard({ primary, secondary, className })}>
      <div className={styles.top}>
        {logo != null ? <span className={styles.logo}>{logo}</span> : null}
        <p className={styles.organization}>{organization}</p>
      </div>
      <div className={styles.body}>{children}</div>
    </section>
  )
}

type PartProps = { children: React.ReactNode; className?: string }

/** The member's photo: an Avatar, at the body's start. */
export function MembershipCardPhoto({ children, className }: PartProps) {
  return <span className={cx(styles.photo, className)}>{children}</span>
}

/** The member's name. */
export function MembershipCardName({ children, className }: PartProps) {
  return <p className={cx(styles.name, className)}>{children}</p>
}

/** The card's facts: `MembershipCardFact`s. */
export function MembershipCardFacts({ children, className }: PartProps) {
  return <dl className={cx(styles.facts, className)}>{children}</dl>
}

/** Props for MembershipCardFact: its name, and its value or a date. */
export type MembershipCardFactProps = {
  /** Its name: "Member no.", "Valid through". */
  label: React.ReactNode
  /** Its value. */
  children?: React.ReactNode
  /** A date, `YYYY-MM-DD`, shown in the locale's medium style instead of children. */
  date?: PlainDate
  className?: string
}

/** One fact on the card. */
export function MembershipCardFact({ label, children, date, className }: MembershipCardFactProps) {
  const { locale } = useLocale()
  return (
    <div className={cx(styles.fact, className)}>
      <dt className={styles.factLabel}>{label}</dt>
      <dd className={styles.factValue}>{date != null ? dateFormat(locale, { dateStyle: 'medium' }).format(toDate(date)) : children}</dd>
    </div>
  )
}

/** The code to scan at check-in: the app's QR code, 64 px square at the front's end, 120 px at the back's start. */
export function MembershipCardCode({ children, className }: PartProps) {
  return <span className={cx(styles.code, className)}>{children}</span>
}

/** Props for MembershipCardBack: its parts, and the color axes. */
export type MembershipCardBackProps = {
  /** The face: a `MembershipCardCode` and a `MembershipCardLink`, and anything else to say there. */
  children: React.ReactNode
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/** A card's back: the code at its start, its parts beside it (§12.27). */
export function MembershipCardBack(props: MembershipCardBackProps) {
  const { children, primary, secondary, className } = props
  const scope = useScopeAttributes()
  return (
    <section {...scope} className={membershipCard({ primary, secondary, className: cx(styles.back, className) })}>
      <div className={styles.body}>{children}</div>
    </section>
  )
}

/** Props for MembershipCardLink: the address, its words, and how it shows. */
export type MembershipCardLinkProps = {
  /** The address the code holds. */
  href: string
  /** The words before it: "Can't scan? Go to". */
  label?: React.ReactNode
  /** The address as shown. Default: `href` without its protocol, `www.` or trailing slash. */
  children?: React.ReactNode
  className?: string
}

/** The code's address written out, a link on screen and the address in print, for whoever can't scan. */
export function MembershipCardLink({ href, label, children, className }: MembershipCardLinkProps) {
  return (
    <p className={cx(styles.link, className)}>
      {label != null ? <span className={styles.linkLabel}>{label}</span> : null}
      <Link href={href} className={styles.linkUrl}>
        {children ?? cleanUrl(href) ?? href}
      </Link>
    </p>
  )
}

/** Props for MembershipCardSides: `div` props (name the pair with `aria-label`), and the two faces. */
export type MembershipCardSidesProps = React.ComponentPropsWithRef<'div'> & {
  /** The front, a `MembershipCard`, then the back, a `MembershipCardBack`. */
  children: React.ReactNode
}

/** A two-sided card: front and back side by side, joined in print at a fold line (§12.27). */
export function MembershipCardSides({ children, className, ...rest }: MembershipCardSidesProps) {
  return (
    <div role="group" {...rest} className={cx(styles.sides, className)}>
      {children}
    </div>
  )
}
