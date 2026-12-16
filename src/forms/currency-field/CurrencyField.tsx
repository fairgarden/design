'use client'

import * as React from 'react'

import { Toggle } from '../../actions/toggle'
import { ToggleGroup } from '../../actions/toggle-group'
import { Field, FieldDescription, FieldLabel } from '../field'
import { Fieldset, FieldsetLegend } from '../fieldset'
import { Input } from '../input'
import { Switch, type SwitchStateLabels } from '../switch'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { parseNumber } from '../../utils/numerals'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import styles from './currency-field.module.css'

/*
 * Currency Field and Amount Picker (§10.25) [D232]: money typed and money
 * chosen. The currency field is the Input (§10.3) with the currency's
 * symbol on the side the locale puts it; it reads the locale's decimal and
 * group marks, shows the amount in them once the field is left, and posts a
 * plain decimal. The amount picker offers preset amounts as a Toggle Group
 * (§9.4), "Other" opening a currency field, and a recurring Switch (§10.9):
 * a donation, a dues payment.
 *
 * Implementation (CSS Modules)
 * - Module: currency-field.module.css; the controls carry the axes and states.
 * - Parts: field, picker, amounts, other.
 */

type ColorProps = {
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: PrimaryScale | null
  /** Secondary Radix scale. Never defaulted. */
  secondary?: RadixScale | null
}

/** The locale's marks for a currency: its symbol and side, its decimal and group marks, its decimals. */
function currencyParts(locale: string, currency: string) {
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
  const parts = format.formatToParts(12345.6)
  const symbolAt = parts.findIndex((part) => part.type === 'currency')
  const integerAt = parts.findIndex((part) => part.type === 'integer')
  // The marks are the locale's number marks: a currency with no decimals (IRR, JPY) shows no decimal mark to read.
  const marks = new Intl.NumberFormat(locale).formatToParts(12345.6)
  return {
    symbol: parts[symbolAt]?.value ?? currency,
    before: symbolAt < integerAt,
    decimal: marks.find((part) => part.type === 'decimal')?.value ?? '.',
    group: marks.find((part) => part.type === 'group')?.value ?? ',',
    digits: format.resolvedOptions().maximumFractionDigits ?? 2,
  }
}

/** An amount as the locale writes it, without its symbol: "1,234.50", "1.234,50". */
function written(value: number, locale: string, digits: number) {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)
}

/**
 * Reads an amount typed in the locale's marks and digits; null when empty,
 * NaN when it isn't one. The currency's symbol may be typed or not; the rest
 * reads as `parseNumber` reads it, so "12.50" in de-DE, where the dot groups,
 * is a mistake, not 1,250.
 */
export function parseAmount(text: string, locale: string, currency: string): number | null {
  const { symbol } = currencyParts(locale, currency)
  return parseNumber(text.replaceAll(symbol, ''), locale)
}

/** Props for CurrencyField: the label, the currency, the amount and its limits. */
export type CurrencyFieldProps = ColorProps & {
  /** The field's label: "Amount". */
  label: React.ReactNode
  /** Help under the field. */
  description?: React.ReactNode
  /** The ISO 4217 code: "USD", "EUR". */
  currency: string
  /** The amount, controlled. */
  value?: number | null
  /** The amount first shown, uncontrolled. */
  defaultValue?: number | null
  /** Called with the amount as it's typed, null when empty. */
  onValueChange?: (value: number | null) => void
  /** Posts the amount as a plain decimal under this name. */
  name?: string
  min?: number
  max?: number
  required?: boolean
  disabled?: boolean
  className?: string
}

/** Money, typed in the locale's marks (§10.25). */
export function CurrencyField(props: CurrencyFieldProps) {
  const { label, description, currency, value: valueProp, defaultValue = null, onValueChange, name, min, max, required, disabled, primary, secondary, className } = props
  const { locale } = useLocale()
  const parts = currencyParts(locale, currency)
  const [own, setOwn] = React.useState<number | null>(defaultValue)
  const value = valueProp === undefined ? own : valueProp
  const [draft, setDraft] = React.useState<string | null>(null)
  const [invalid, setInvalid] = React.useState(false)
  const shown = draft ?? (value == null ? '' : written(value, locale, parts.digits))
  const symbol = <span className={styles.symbol}>{parts.symbol}</span>

  const take = (text: string) => {
    const amount = parseAmount(text, locale, currency)
    const wrong = amount != null && (Number.isNaN(amount) || (min != null && amount < min) || (max != null && amount > max))
    setInvalid(wrong)
    if (wrong) return
    if (valueProp === undefined) setOwn(amount)
    onValueChange?.(amount)
  }

  return (
    <Field className={cx(styles.field, className)} invalid={invalid} primary={primary} secondary={secondary}>
      <FieldLabel>{label}</FieldLabel>
      <Input
        inputMode="decimal"
        autoComplete="transaction-amount"
        prefix={parts.before ? symbol : undefined}
        suffix={parts.before ? undefined : symbol}
        value={shown}
        required={required}
        disabled={disabled}
        onChange={(event) => {
          setDraft(event.currentTarget.value)
          take(event.currentTarget.value)
        }}
        // Leaving shows the amount as the locale writes it; a wrong entry stays as typed, marked, to be corrected.
        onBlur={() => {
          if (!invalid) setDraft(null)
        }}
      />
      {description != null ? <FieldDescription>{description}</FieldDescription> : null}
      {name != null ? <input type="hidden" name={name} value={value == null ? '' : value.toFixed(parts.digits)} /> : null}
    </Field>
  )
}

type RecurringProps =
  | {
      /** Repeats the gift or payment: a Switch under the amounts. */
      recurring: boolean | undefined
      /** Called when the Switch turns. */
      onRecurringChange: (recurring: boolean) => void
      /** The Switch's words: "Give monthly". */
      recurringLabel: React.ReactNode
      /** The Switch's state words: `{ on: 'Monthly', off: 'Once' }`. */
      recurringStateLabels: SwitchStateLabels
    }
  | { recurring?: undefined; onRecurringChange?: undefined; recurringLabel?: React.ReactNode; recurringStateLabels?: SwitchStateLabels }

/** Props for AmountPicker: the legend, the presets, the amount, and the "Other" words. */
export type AmountPickerProps = ColorProps &
  RecurringProps & {
    /** The group's legend: "Gift amount". */
    label: React.ReactNode
    /** The ISO 4217 code. */
    currency: string
    /** The preset amounts, in order. */
    amounts: readonly number[]
    /** The amount picked or typed. */
    value: number | null
    /** Called with the amount. */
    onValueChange: (value: number | null) => void
    /** The "Other" choice, and its field's label: "Other amount". */
    otherLabel: React.ReactNode
    /** Posts the amount under this name. */
    name?: string
    className?: string
  }

const OTHER = 'other'

/** Preset amounts, an "Other" amount, and a recurring switch (§10.25). */
export function AmountPicker(props: AmountPickerProps) {
  const { label, currency, amounts, value, onValueChange, otherLabel, name, recurring, onRecurringChange, recurringLabel, recurringStateLabels, primary, secondary, className } = props
  const { locale } = useLocale()
  const preset = value != null && amounts.includes(value)
  const [other, setOther] = React.useState(value != null && !preset)
  const picked = other ? OTHER : preset ? String(value) : null
  const money = (amount: number) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: Number.isInteger(amount) ? 0 : undefined }).format(amount)

  return (
    <Fieldset className={cx(styles.picker, className)} primary={primary} secondary={secondary}>
      <FieldsetLegend>{label}</FieldsetLegend>
      <ToggleGroup
        variant="chip"
        label={typeof label === 'string' ? label : undefined}
        className={styles.amounts}
        value={picked == null ? [] : [picked]}
        onValueChange={(next: string[]) => {
          const choice = next[0]
          if (choice == null) return
          if (choice === OTHER) {
            setOther(true)
            onValueChange(null)
          } else {
            setOther(false)
            onValueChange(Number(choice))
          }
        }}
      >
        {amounts.map((amount) => (
          <Toggle key={amount} value={String(amount)}>
            {money(amount)}
          </Toggle>
        ))}
        <Toggle value={OTHER}>{otherLabel}</Toggle>
      </ToggleGroup>
      {other ? <CurrencyField className={styles.other} label={otherLabel} currency={currency} value={value} onValueChange={onValueChange} min={0} /> : null}
      {onRecurringChange != null && recurringStateLabels != null ? (
        <Switch stateLabels={recurringStateLabels} checked={recurring === true} onCheckedChange={(checked) => onRecurringChange(checked)}>
          {recurringLabel}
        </Switch>
      ) : null}
      {name != null ? <input type="hidden" name={name} value={value == null ? '' : String(value)} /> : null}
    </Fieldset>
  )
}
