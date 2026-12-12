import * as React from 'react'

import styles from './visually-hidden.module.css'

/*
 * Words: how the components take every word they show or announce. A
 * component holds none of its own: it asks for them in its props, so an app
 * in any language passes its own, and no English is left behind.
 *
 * - Words drawn as text, or that name a control, are React nodes, so a
 *   message component goes straight in: `label={<Locale.Close />}`.
 * - Words only an HTML attribute can hold (a landmark's `aria-label`, a
 *   `placeholder`) are strings.
 * - Words that say a value the component holds take the value: see `Words`.
 */

/**
 * Words that may say values only the component knows, such as what the
 * reader typed. Pass a function to say them: it returns the whole message, so
 * its word order and plurals are the translation's own. Pass the words
 * themselves when they don't need the values, which a server component can do
 * too.
 */
export type Words<Values extends readonly unknown[]> =
  | React.ReactNode
  | ((...values: Values) => React.ReactNode)

/** The words, given the values they may say. */
export function say<Values extends readonly unknown[]>(
  words: Words<Values>,
  ...values: Values
): React.ReactNode {
  return typeof words === 'function' ? words(...values) : words
}

/** Props for VisuallyHidden: `span` props. */
export type VisuallyHiddenProps = React.ComponentPropsWithRef<'span'>

/** Text for assistive technology only. Renders nothing without children. */
export function VisuallyHidden(props: VisuallyHiddenProps) {
  const { className, children, ...rest } = props
  if (children == null || children === false || children === '') return null
  return (
    <span {...rest} className={className ? `${styles.hidden} ${className}` : styles.hidden}>
      {children}
    </span>
  )
}
