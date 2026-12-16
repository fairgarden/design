import * as React from 'react'
import { Column, Row, Section } from 'react-email'

import { dateFormat, toDate, type PlainDate } from '../../forms/date-field/dates'
import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { painter } from '../../utils/email/painter'
import { componentNode, type EmailScope } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/** Props for the email TransactionList: the list's name, the entries' currency, and the entries. */
export interface TransactionListProps {
  /** The list's accessible name: "March transactions". */
  label: string
  /** The entries' ISO 4217 code; an entry may set its own. */
  currency: string
  /** The locale dates and amounts are written in. Default: the email's `lang`. */
  locale?: string
  /** The entries: `Transaction`s, in order. */
  children: React.ReactNode
  /** Primary Radix scale. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale. Never defaulted. */
  secondary?: RadixScale
}

/** A list's currency and locale, by the chain of the scope it hands its entries. */
const lists = new WeakMap<EmailScope['chain'], { currency: string; locale: string }>()

/**
 * Transaction List (§8.18) in email: a receipt, a donation's
 * acknowledgment, the month's entries in a treasurer's report. Each entry
 * its date over what it was and its category, its signed amount at the end,
 * over a hairline, as on the web; dates and amounts in the email's locale.
 */
export function TransactionList(props: TransactionListProps) {
  const { label, currency, locale, children, primary, secondary } = props
  const scope = emailScope(props)
  const inner: EmailScope = { ...scope, chain: [...scope.chain, componentNode(scope, { primary, secondary })] }
  lists.set(inner.chain, { currency, locale: locale ?? scope.lang ?? 'en' })
  return (
    <Section role="list" aria-label={label} style={{ width: '100%' }}>
      <ScopeChildren scope={inner}>{children}</ScopeChildren>
    </Section>
  )
}

/** Props for the email Transaction: its day, its amount, what it was. */
export interface TransactionProps {
  /** Its day, `YYYY-MM-DD`. */
  date: PlainDate
  /** The amount: positive in, negative out, signed in the locale's format. */
  amount: number
  /** Its ISO 4217 code. Default: the list's. */
  currency?: string
  /** What it was: "Seed order". */
  children: React.ReactNode
  /** Its category, after it: "Supplies". */
  category?: React.ReactNode
  /** After the amount: a link to the receipt. */
  end?: React.ReactNode
}

/** One entry: its date, what it was and its category, its amount at the end. */
export function Transaction(props: TransactionProps) {
  const { date, amount, currency, children, category, end } = props
  const scope = emailScope(props)
  const list = lists.get(scope.chain) ?? { currency: currency ?? 'USD', locale: scope.lang ?? 'en' }
  const paint = painter(scope)
  const caption = paint((read) => ({ ...typeStyle('caption', read), color: read('--role-muted'), margin: 0 }), typeNarrow('caption', paint.light))
  const name = paint(
    (read) => ({ ...typeStyle('bodyUi', read), color: read('--primary12'), overflowWrap: 'anywhere' }) as React.CSSProperties,
    typeNarrow('bodyUi', paint.light)
  )
  const amountPaint = paint((read) => ({ ...typeStyle('data', read), color: read('--primary12') }), typeNarrow('data', paint.light))
  const hairline = paint((read) => ({ borderBottomColor: read('--role-hairline') }))
  const money = new Intl.NumberFormat(list.locale, { style: 'currency', currency: currency ?? list.currency, signDisplay: 'exceptZero' })
  const cell: React.CSSProperties = { verticalAlign: 'middle', whiteSpace: 'nowrap', paddingLeft: px(sizePx[3]) }
  return (
    <Section
      role="listitem"
      className={hairline.className}
      style={{ ...hairline.style, width: '100%', padding: `${px(sizePx[2])} 0`, borderBottomWidth: px(borderPx[1]), borderBottomStyle: 'solid' }}
    >
      <Row>
        <Column style={{ verticalAlign: 'middle' }}>
          <p className={caption.className} style={caption.style}>
            <time dateTime={date}>{dateFormat(list.locale, { dateStyle: 'medium' }).format(toDate(date))}</time>
          </p>
          {/* What it was, then its category, --size-px-2 apart, wrapping. */}
          <p style={{ margin: 0, fontSize: 0, lineHeight: 0 }}>
            <span className={name.className} style={{ ...name.style, display: 'inline-block', verticalAlign: 'top', marginRight: px(sizePx[2]) }}>
              {children}
            </span>
            {category != null ? (
              <span className={caption.className} style={{ ...caption.style, display: 'inline-block', verticalAlign: 'top' }}>
                {category}
              </span>
            ) : null}
          </p>
        </Column>
        <Column className={amountPaint.className} style={{ ...cell, ...amountPaint.style, width: '1%', textAlign: 'right' }}>
          {money.format(amount)}
        </Column>
        {end != null ? <Column style={{ ...cell, width: '1%' }}>{end}</Column> : null}
      </Row>
    </Section>
  )
}
