'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { dateFormat, toDate, type PlainDate } from '../../forms/date-field/dates'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { StatusMark } from '../../utils/StatusMark'
import { say, type Words } from '../../utils/words'
import styles from './ledger.module.css'

/*
 * Ledger (§8.18) [D233]: a budget's lines and an account's transactions.
 * A budget line sets what was spent against what was budgeted: an outlined
 * bar (a line and a fill [D12]), the amounts in the locale's currency, and
 * what is left or how far over, in words; over budget the bar is full and
 * hatched (§4) with the danger glyph, never a color alone. A transaction
 * list sets each entry's date, what it was, its category, and its amount
 * signed in the locale's format ("+$40.00", "−$120.00"): the sign carries
 * in and out, in print and under forced colors.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: ledger.module.css; CVA functions `budgetLines`, `transactionList`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; a transaction's link owns its own.
 * - Parts: budget, line, lineHead, lineName, lineAmounts, track, bar (its
 *   length is --budget-ratio; `over` hatched), lineNote; transactions,
 *   entry, entryDate, entryMain, entryName, entryCategory, entryAmount.
 */
export const budgetLines = cva(styles.budget, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

export const transactionList = cva(styles.transactions, {
  variants: {
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof budgetLines>

const money = (locale: string, currency: string, value: number, sign: Intl.NumberFormatOptions['signDisplay'] = 'auto') =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, signDisplay: sign }).format(value)

/** Props for BudgetLines: `ul` props, the list's name and the color axes. */
export type BudgetLinesProps = React.ComponentPropsWithRef<'ul'> & {
  /** The list's accessible name: "Spring budget". */
  'aria-label'?: string
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale: the bars. Never defaulted. */
  secondary?: Variants['secondary']
}

/** A budget, line by line (§8.18). */
export function BudgetLines(props: BudgetLinesProps) {
  const { primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  return <ul {...rest} {...scope} className={budgetLines({ primary, secondary, className })} />
}

/** Props for BudgetLine: the category, its budget and spending, and the words. */
export type BudgetLineProps = {
  /** The category: "Seeds and soil". */
  label: React.ReactNode
  /** The ISO 4217 code. */
  currency: string
  /** What was budgeted. */
  budget: number
  /** What was spent. */
  actual: number
  /** The amounts beside the name: "$320 of $500", from a function given both, formatted. */
  amountsLabel: Words<[actual: string, budget: string]>
  /** What is left: "$180 left", from a function given it, formatted. */
  remainingLabel: Words<[remaining: string]>
  /** How far over: "$40 over", from a function given it, formatted. */
  overLabel: Words<[over: string]>
  /** The danger glyph's word when over: "Over budget". */
  overStatusLabel?: string
  className?: string
}

/** One line of a budget (§8.18). */
export function BudgetLine(props: BudgetLineProps) {
  const { label, currency, budget, actual, amountsLabel, remainingLabel, overLabel, overStatusLabel, className } = props
  const { locale } = useLocale()
  const over = actual > budget
  const ratio = budget > 0 ? Math.min(1, actual / budget) : actual > 0 ? 1 : 0
  return (
    <li className={cx(styles.line, over ? styles.over : undefined, className)}>
      <div className={styles.lineHead}>
        <span className={styles.lineName}>{label}</span>
        <span className={styles.lineAmounts}>{say(amountsLabel, money(locale, currency, actual), money(locale, currency, budget))}</span>
      </div>
      <span className={styles.track} aria-hidden="true">
        <span className={over ? cx(styles.bar, styles.overBar) : styles.bar} style={{ '--budget-ratio': ratio } as React.CSSProperties} />
      </span>
      <p className={styles.lineNote}>
        {over ? <StatusMark status="danger" label={overStatusLabel ?? null} /> : null}
        {over ? say(overLabel, money(locale, currency, actual - budget)) : say(remainingLabel, money(locale, currency, budget - actual))}
      </p>
    </li>
  )
}

interface TransactionListContextValue {
  currency: string
  locale: string
}

const TransactionListContext = React.createContext<TransactionListContextValue>({ currency: 'USD', locale: 'en-US' })

/** Props for TransactionList: the list's name, the entries' currency, and the entries. */
export type TransactionListProps = {
  /** The list's accessible name: "March transactions". */
  label: string
  /** The entries' ISO 4217 code; an entry may set its own. */
  currency: string
  /** The entries: `Transaction`s, in order. */
  children: React.ReactNode
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/** An account's entries, in and out (§8.18). */
export function TransactionList(props: TransactionListProps) {
  const { label, currency, children, primary, secondary, className } = props
  const { locale } = useLocale()
  const scope = useScopeAttributes()
  return (
    <TransactionListContext.Provider value={{ currency, locale }}>
      <ul {...scope} aria-label={label} className={transactionList({ primary, secondary, className })}>
        {children}
      </ul>
    </TransactionListContext.Provider>
  )
}

/** Props for Transaction: its day, its amount, what it was, and where its record is. */
export type TransactionProps = {
  /** Its day, `YYYY-MM-DD`. */
  date: PlainDate
  /** The amount: positive in, negative out, signed in the locale's format. */
  amount: number
  /** Its ISO 4217 code. Default: the list's. */
  currency?: string
  /** What it was: "Seed order", or a link to its record. */
  children: React.ReactNode
  /** Its category, under it: "Supplies", a Tag. */
  category?: React.ReactNode
  /** After the amount: a receipt link, a Menu. */
  end?: React.ReactNode
  className?: string
}

/** One entry of an account (§8.18). */
export function Transaction(props: TransactionProps) {
  const { date, amount, currency, children, category, end, className } = props
  const list = React.useContext(TransactionListContext)
  return (
    <li className={cx(styles.entry, className)}>
      <time className={styles.entryDate} dateTime={date}>
        {dateFormat(list.locale, { dateStyle: 'medium' }).format(toDate(date))}
      </time>
      <div className={styles.entryMain}>
        <span className={styles.entryName}>{children}</span>
        {category != null ? <span className={styles.entryCategory}>{category}</span> : null}
      </div>
      <span className={styles.entryAmount}>{money(list.locale, currency ?? list.currency, amount, 'exceptZero')}</span>
      {end != null ? <span className={styles.entryEnd}>{end}</span> : null}
    </li>
  )
}
