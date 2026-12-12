import * as React from 'react'

/**
 * Whether `text` is a phone number: digits and marks, with no letters.
 * Digits and parentheses take the direction of the text around them, so
 * "(802) 555-0142" would read "555-0142 (802)" in right-to-left text. An
 * address has letters that order it, and a number with a word beside it is
 * a sentence, whose author puts the number in an element of its own.
 */
export function isPhoneNumber(text: React.ReactNode): text is string {
  return typeof text === 'string' && /\d/.test(text) && !/\p{L}/u.test(text)
}

/** `text` in its own order where it is a phone number, else as it is. An email's is utils/email/phoneNumber.tsx. */
export function phoneNumber(text: React.ReactNode): React.ReactNode {
  return isPhoneNumber(text) ? <bdi dir="ltr">{text}</bdi> : text
}
