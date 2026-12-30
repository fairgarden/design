'use client'

import * as React from 'react'

import { asciiDigits } from '../../utils/numerals'

/*
 * Internal: the box of a NumberField, in the digits of any script. Base UI
 * reads 0 to 9, ١٢, ۱۲, １２, and 一二, and lets nobody type another, not even on
 * a page that writes it, as one in Bengali does. So it is told of 0 to 9
 * alone, and the box shows what somebody typed as they typed it, and the
 * page's own digits otherwise.
 *
 * Not exported from any index.
 */

/** The digits Base UI reads. Of a number written in others it can't read back even its own. */
const READ = new Set(['latn', 'arab', 'arabext', 'fullwide', 'hanidec'])

/** The locale for Base UI to work in: the page's, but in 0 to 9 where it can't read the page's digits. */
export function readable(locale: Intl.LocalesArgument): Intl.LocalesArgument {
  const { locale: tag, numberingSystem } = new Intl.NumberFormat(locale).resolvedOptions()
  return READ.has(numberingSystem) ? locale : new Intl.Locale(tag, { numberingSystem: 'latn' }).toString()
}

/** The locale's ten digits. 0 to 9 where each takes the room of two (Chakma), or the cursor would be somewhere else for Base UI than in the box. */
function digitsOf(locale: string): string[] {
  const { format } = new Intl.NumberFormat(locale, { useGrouping: false })
  const digits = Array.from({ length: 10 }, (_, digit) => format(digit))
  return digits.every((digit) => digit.length === 1) ? digits : Array.from({ length: 10 }, (_, digit) => String(digit))
}

/** The event as Base UI is to see it: with `but` in place of its own, and stopped whenever Base UI stops it. */
const seenAs = <Seen extends React.SyntheticEvent>(event: Seen, but: object): Seen =>
  Object.assign(Object.create(event), { preventDefault: () => event.preventDefault(), stopPropagation: () => event.stopPropagation() }, but)

export interface AnyDigitsProps extends React.ComponentPropsWithRef<'input'> {
  /** The locale whose digits the box shows. */
  digitsIn: string
}

/** Base UI's input, given to it as `render`. */
export function AnyDigits({ digitsIn, value, onBlur, onChange, onKeyDown, onPaste, ...rest }: AnyDigitsProps) {
  const digits = React.useMemo(() => digitsOf(digitsIn), [digitsIn])
  const number = String(value ?? '')
  // As it was typed for as long as that is the number, and letter for letter: with other digits in the box the cursor would jump to the end.
  const [typed, setTyped] = React.useState<string | null>(null)
  const isTyped = typed !== null && typed.length === number.length && asciiDigits(typed) === number
  if (typed !== null && !isTyped) setTyped(null)

  return (
    <input
      {...rest}
      value={isTyped ? typed : number.replace(/\d/g, (digit) => digits[Number(digit)])}
      onBlur={(event) => {
        setTyped(null)
        onBlur?.(event)
      }}
      onChange={(event) => {
        const text = event.currentTarget.value
        setTyped(text)
        onChange?.(seenAs(event, { currentTarget: { value: asciiDigits(text) } }))
      }}
      onKeyDown={(event) => onKeyDown?.(seenAs(event, { key: asciiDigits(event.key) }))}
      onPaste={(event) => onPaste?.(seenAs(event, { clipboardData: { getData: (type: string) => asciiDigits(event.clipboardData.getData(type)) } }))}
    />
  )
}
