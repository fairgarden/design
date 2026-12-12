import * as React from 'react'

/** The `$$typeof` of a lazy value, absent from React's own types. */
const LAZY = Symbol.for('react.lazy')

/**
 * The `href` of the element a `render` prop gives, if it has one: how a
 * component knows it renders a link.
 *
 * An element a server component passes can reach the server's render of a
 * client component as a lazy wrapper, with no props to read, and the
 * browser's as the element itself (https://github.com/react/react/issues/32392).
 * Read as it comes, the two would disagree, so the wrapper is opened first,
 * as Base UI does before it renders one.
 */
export function renderHref(render: unknown): unknown {
  const lazy = (render as { $$typeof?: symbol } | null | undefined)?.$$typeof === LAZY
  const element = lazy ? React.Children.toArray(render as React.ReactNode)[0] : render
  return React.isValidElement<{ href?: unknown } | null>(element) ? element.props?.href : undefined
}
