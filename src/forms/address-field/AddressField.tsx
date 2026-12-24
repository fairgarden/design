'use client'

import * as React from 'react'

import { Field, FieldLabel } from '../field'
import { FieldMessages, hasError, refusedControl } from '../field/messages'
import { Fieldset, FieldsetLegend } from '../fieldset'
import { Input } from '../input'
import { Select } from '../select'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { say, type Words } from '../../utils/words'
import styles from './address-field.module.css'

/*
 * Address Field (§10.26) [D235]: a postal address in the order its country
 * writes it. A Fieldset (§10.2) of a country Select (names from Intl, in
 * the page's language) and the address's lines, city, region and postal
 * code, in that country's order: postal code before the city in most of
 * Europe, largest to smallest in Japan, Korea and China, no region in the
 * United Kingdom. Each field takes its `autocomplete` token, so browsers
 * fill it; the region's and postal code's names can follow the country
 * ("State", "ZIP code"; "Province", "Postal code").
 *
 * Implementation (CSS Modules)
 * - Module: address-field.module.css; the Fieldset and fields carry the
 *   axes and states.
 * - Parts: base, row (city, region and postal code share it from 480 px).
 * - Container: `base`; below 480 px every field takes its own line.
 */

/** A postal address. */
export interface Address {
  /** ISO 3166-1 alpha-2: "US", "DE". */
  country: string
  line1: string
  line2?: string
  city: string
  region?: string
  postal: string
}

/** A part of an address, besides its country. */
export type AddressPart = 'line1' | 'line2' | 'city' | 'region' | 'postal'
type Part = AddressPart

/** The order of the parts, by country; rows group what shares a line. */
const ORDERS: Record<string, Part[][]> = {
  default: [['line1'], ['line2'], ['city', 'region', 'postal']],
  GB: [['line1'], ['line2'], ['city', 'postal']],
  IE: [['line1'], ['line2'], ['city', 'region', 'postal']],
  postalFirst: [['line1'], ['line2'], ['postal', 'city']],
  largeFirst: [['postal'], ['region', 'city'], ['line1'], ['line2']],
}
const POSTAL_FIRST = new Set(['AT', 'BE', 'CH', 'DE', 'DK', 'ES', 'FI', 'FR', 'IT', 'LU', 'NL', 'NO', 'PL', 'PT', 'SE', 'CZ', 'SK', 'HU', 'IS', 'GR', 'TR', 'IL', 'HT'])
const LARGE_FIRST = new Set(['JP', 'KR', 'CN', 'TW'])

/**
 * The parts of an address in `country`'s order, a row to each array: for
 * an address form laid out by the app.
 */
export function addressOrder(country: string): AddressPart[][] {
  if (ORDERS[country]) return ORDERS[country]
  if (POSTAL_FIRST.has(country)) return ORDERS.postalFirst
  if (LARGE_FIRST.has(country)) return ORDERS.largeFirst
  return ORDERS.default
}

/** Each part's `autocomplete` token, so browsers fill it. */
export const addressAutocomplete: Readonly<Record<AddressPart, string>> = {
  line1: 'address-line1',
  line2: 'address-line2',
  city: 'address-level2',
  region: 'address-level1',
  postal: 'postal-code',
}

/** The fields' names; the region's and postal code's may follow the country. */
export interface AddressLabels {
  country: React.ReactNode
  line1: React.ReactNode
  line2: React.ReactNode
  city: React.ReactNode
  region: Words<[country: string]>
  postal: Words<[country: string]>
}

/** Props for AddressField: the legend, the countries offered, the address, and the fields' names. */
export type AddressFieldProps = {
  /** The fieldset's legend: "Mailing address". */
  legend: React.ReactNode
  /** The countries offered, ISO 3166-1 alpha-2; named in the page's language and sorted by it. */
  countries: readonly string[]
  /** The address, controlled. */
  value?: Address
  /** The address first shown, uncontrolled. */
  defaultValue?: Address
  /** Called with the address as it's typed. */
  onValueChange?: (value: Address) => void
  /** The fields' names. */
  labels: AddressLabels
  /**
   * What your server said was wrong, each under its own field, for as long as
   * you pass it. In a `Form` with `errors` of its own, name them there as the
   * parts are posted, `address.city`.
   */
  errors?: Partial<Record<AddressPart, React.ReactNode>>
  /** Said under a `required` part left empty, in a `Form`; given which part, `(part) => …`: "Enter the city". */
  emptyError?: Words<[part: AddressPart]>
  /** Posts the parts as `name.country`, `name.line1` … */
  name?: string
  /** Every part but the second line and the region is required. */
  required?: boolean
  disabled?: boolean
  /** Primary Radix scale. Never defaulted. */
  primary?: PrimaryScale | null
  /** Secondary Radix scale. Never defaulted. */
  secondary?: RadixScale | null
  className?: string
}

/** A postal address, in its country's order. */
export function AddressField(props: AddressFieldProps) {
  const { legend, countries, value: valueProp, defaultValue, onValueChange, labels, errors, emptyError, name, required, disabled, primary, secondary, className } = props
  const { locale } = useLocale()
  const [own, setOwn] = React.useState<Address>(defaultValue ?? { country: countries[0] ?? '', line1: '', city: '', postal: '' })
  const value = valueProp ?? own
  const set = (part: keyof Address, next: string) => {
    const address = { ...value, [part]: next }
    if (valueProp === undefined) setOwn(address)
    onValueChange?.(address)
  }
  const names = React.useMemo(() => {
    let display: Intl.DisplayNames | null = null
    try {
      display = new Intl.DisplayNames(locale, { type: 'region' })
    } catch {
      display = null
    }
    return countries
      .map((code) => ({ value: code, label: display?.of(code) ?? code }))
      .sort((a, b) => a.label.localeCompare(b.label, locale))
  }, [countries, locale])

  const fieldName = (part: string) => (name == null ? undefined : `${name}.${part}`)
  const label = (part: Part): React.ReactNode =>
    part === 'region' ? say(labels.region, value.country) : part === 'postal' ? say(labels.postal, value.country) : labels[part]

  return (
    <Fieldset className={cx(styles.base, className)} disabled={disabled} primary={primary} secondary={secondary}>
      <FieldsetLegend>{legend}</FieldsetLegend>
      <Field>
        <FieldLabel nativeLabel={false}>{labels.country}</FieldLabel>
        <Select items={names} value={value.country} onValueChange={(next) => set('country', (next as string | null) ?? '')} />
      </Field>
      {name != null ? <input type="hidden" name={fieldName('country')} value={value.country} /> : null}
      {addressOrder(value.country).map((row) => (
        <div key={row.join()} className={styles.row}>
          {row.map((part) => (
            <Field key={part} className={styles[part]}>
              <FieldLabel>{label(part)}</FieldLabel>
              <Input
                name={fieldName(part)}
                autoComplete={addressAutocomplete[part]}
                required={required === true && part !== 'line2' && part !== 'region'}
                value={value[part] ?? ''}
                onChange={(event) => set(part, event.currentTarget.value)}
                {...(hasError(errors?.[part]) ? refusedControl : null)}
              />
              <FieldMessages error={errors?.[part]} emptyError={say(emptyError, part)} />
            </Field>
          ))}
        </div>
      ))}
    </Fieldset>
  )
}
