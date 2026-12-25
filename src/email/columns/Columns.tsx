import * as React from 'react'
import { Column, Row } from 'react-email'

import { emailScope, expandItems } from '../../utils/email/expand'
import { px, sizePx } from '../../utils/email/tokens'
import type { StackGap } from '../stack/Stack'

/** Props for Columns: the gap, the alignment, and the narrow behavior. */
export interface ColumnsProps {
  /** The gutter between columns (and between stacked columns), a `--size-px-*` step. Default `5` (24 px). */
  gap?: StackGap
  /** Stack the columns, full width, below 480 px. Default `true`. */
  stack?: boolean
  /** Vertical alignment in a row. Default `top`. */
  align?: 'top' | 'middle' | 'bottom'
  /** How many columns the row has: fewer children leave the last ones empty, so a row of one keeps half the width. Default: one per child. */
  count?: number
  /** One child per column. */
  children?: React.ReactNode
}

/**
 * Equal columns side by side (email only), as the web lays out a grid: a
 * React Email Row in fixed table layout whose gutters are Columns of their
 * own, so every column gets the same width. Below 480 px the columns stack,
 * full width, the gutter between them as space above; Outlook on Windows,
 * which reads no media queries, keeps the row.
 */
export function Columns(props: ColumnsProps) {
  const { gap = 5, stack = true, align = 'top', count, children } = props
  const scope = emailScope(props)
  const given = expandItems(children, scope)
  const items: React.ReactNode[] = count != null && count > given.length ? [...given, ...Array.from({ length: count - given.length }, () => null)] : given
  const gutter = gap === 0 ? 0 : sizePx[gap]
  const stacked = stack ? scope.styles.add({ light: {}, narrow: { display: 'block', width: '100%' } }) : undefined
  const stackedNext = stack
    ? scope.styles.add({ light: {}, narrow: { display: 'block', width: '100%', paddingTop: px(gutter) } })
    : undefined
  const hidden = stack ? scope.styles.add({ light: {}, narrow: { display: 'none' } }) : undefined

  return (
    <Row style={{ width: '100%', tableLayout: 'fixed' }}>
      {items.flatMap((child, index) => [
        ...(index > 0 && gutter > 0
          ? [
              <Column key={`gap-${index}`} className={hidden} width={gutter} style={{ width: px(gutter), fontSize: 0, lineHeight: 0 }}>
                &nbsp;
              </Column>,
            ]
          : []),
        <Column key={index} className={index > 0 ? stackedNext : stacked} valign={align} style={{ verticalAlign: align }}>
          {child}
        </Column>,
      ])}
    </Row>
  )
}
