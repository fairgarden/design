import * as React from 'react'
import { Section } from 'react-email'

import { emailScope, expandItems } from '../../utils/email/expand'
import { px, sizePx } from '../../utils/email/tokens'

/** A `--size-px-*` step. */
export type StackGap = keyof typeof sizePx | 0

/** Props for Stack: the gap and the alignment. */
export interface StackProps {
  /** The space between the children, a `--size-px-*` step (`3` is 16 px). Default `3`. */
  gap?: StackGap
  /** The children's alignment. Default `start`. */
  align?: 'start' | 'center'
  children?: React.ReactNode
}

/**
 * Children one above the other with a fixed gap (email only): a React Email
 * Section each, inside one of their own, the gap as the next one's top padding, since email clients
 * disagree on margins. Empty children (`null`, `false`) take no row, and a
 * component that returns several elements gives each its own row.
 */
export function Stack(props: StackProps) {
  const { gap = 3, align = 'start', children } = props
  const items = expandItems(children, emailScope(props))
  const space = gap === 0 ? 0 : sizePx[gap]
  const textAlign = align === 'center' ? 'center' : 'left'
  // One Section around the rows, so a Stack inside another stays one item of it.
  return (
    <Section>
      {items.map((child, index) => (
        <Section key={index} style={{ paddingTop: index > 0 && space > 0 ? px(space) : 0, textAlign }}>
          {child}
        </Section>
      ))}
    </Section>
  )
}
