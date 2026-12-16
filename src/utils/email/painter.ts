import type * as React from 'react'

import type { CascadeNode } from './cascade'
import { resolve, type EmailScope, type Read } from './scope'

/** A part's inline light style, and the class that carries its dark, narrow and print styles. */
export interface Painted {
  style: React.CSSProperties
  className: string | undefined
}

/**
 * Paints a component's parts in `scope` (with its own `node`): give it a
 * part's style as a function of a mode's reader, and it returns the inline
 * light style and the class registered for dark mode, print and, given
 * `narrow`, the narrow layout. The readers stay at hand as `light`, `dark`
 * and `print`.
 */
export function painter(scope: EmailScope, node?: CascadeNode) {
  const reads = resolve(scope, node)
  const paint = (style: (read: Read) => React.CSSProperties, narrow?: React.CSSProperties): Painted => {
    const light = style(reads.light)
    return { style: light, className: scope.styles.add({ light, dark: style(reads.dark), narrow, print: style(reads.print) }) }
  }
  return Object.assign(paint, reads)
}
