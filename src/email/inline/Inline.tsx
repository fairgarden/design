import * as React from 'react'
import { Column, Row } from 'react-email'

import { emailScope, expandItems } from '../../utils/email/expand'
import { px, sizePx } from '../../utils/email/tokens'
import type { StackGap } from '../stack/Stack'

/** Props for Inline: the gap, the alignment, and the narrow behavior. */
export interface InlineProps {
  /** The space between items, a `--size-px-*` step. Default `2-5` (12 px, the gap of a row of buttons). */
  gap?: StackGap
  /** The row's alignment in its column. Default `start`. */
  align?: 'start' | 'center'
  /** Stack the items below 480 px. Default `false`. */
  stack?: boolean
  /** One child per item. */
  children?: React.ReactNode
}

/**
 * Items at their own width in one row (email only): a row of buttons or
 * links, as a flex row with a gap lays them out on the web. It is built on React
 * Email's `Row` and `Column`. An email table can't wrap, so a row that might not
 * fit a phone takes `stack`.
 */
export function Inline(props: InlineProps) {
  const { gap = '2-5', align = 'start', stack = false, children } = props
  const scope = emailScope(props)
  const items = expandItems(children, scope)
  const space = gap === 0 ? 0 : sizePx[gap]
  const stacked = stack ? scope.styles.add({ light: {}, narrow: { display: 'block', paddingLeft: '0', paddingTop: px(space) } }) : undefined
  const first = stack ? scope.styles.add({ light: {}, narrow: { display: 'block' } }) : undefined

  return (
    <Row width={undefined} align={align === 'center' ? 'center' : undefined} style={align === 'center' ? { margin: '0 auto' } : undefined}>
      {items.map((child, index) => (
        <Column
          key={index}
          className={index > 0 ? stacked : first}
          valign="middle"
          style={{ paddingLeft: index > 0 ? px(space) : 0, verticalAlign: 'middle' }}
        >
          {child}
        </Column>
      ))}
    </Row>
  )
}
