import * as React from 'react'
import { Column, Hr, Row } from 'react-email'

import { emailScope } from '../../utils/email/expand'
import { componentNode, resolve, type Read } from '../../utils/email/scope'
import { borderPx, px } from '../../utils/email/tokens'
import type { PrimaryScale, RadixScale } from '../../utils/scales'

/** Props for Separator: the variant and color axes of the web Separator (horizontal only). */
export interface SeparatorProps {
  /**
   * The line by role: `rule` (default) in `--role-rule`, a division the
   * reader must find; `hairline` in `--role-hairline`, where whitespace also
   * carries structure; `doubleHair` for totals; `ruleDot` for a thematic
   * break. (The web's `dotted` draws true round dots in SVG, which email
   * clients don't all show; it has no email equivalent.)
   */
  variant?: 'rule' | 'hairline' | 'doubleHair' | 'ruleDot'
  /** Primary Radix scale: the line color. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale, accepted for the shared color contract. Never defaulted. */
  secondary?: RadixScale
}

/** `--fgd-ornament-dot`, `--fgd-ornament-dot-gap` and `--fgd-double-hair-gap` (tokens.css), in px. */
const ornamentDot = 5
const ornamentGap = 10
const doubleHairGap = 3

/** A cell that is only its border: no line box of its own in any client. */
const lineCell: React.CSSProperties = { padding: 0, fontSize: 0, lineHeight: 0, msoLineHeightRule: 'exactly' } as React.CSSProperties

/**
 * The Separator (§9.12) in email: a horizontal `--border-size-1` line in its
 * role's ink, React Email's Hr with its border overridden (the rule–dot–rule
 * ornament on its Row and Columns). Hidden from assistive technology
 * (`aria-hidden`, and the ornament's layout table), as an email's layout
 * tables are; a separator whose grouping matters needs a heading. Lines print black at `--border-size-1` (0.75 pt),
 * the ornament's dot too.
 */
export function Separator(props: SeparatorProps) {
  const { variant = 'rule', primary, secondary } = props
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope, componentNode(scope, { primary, secondary }))
  const ink = (read: Read) => read(variant === 'hairline' ? '--role-hairline' : variant === 'ruleDot' ? '--primary12' : '--role-rule')

  if (variant === 'ruleDot') {
    const segment = (read: Read): React.CSSProperties => ({ borderTopColor: ink(read) })
    // The dot is a fill, which no client prints by default: in print it is a border all round, as the web's SVG dot prints.
    const dot = (read: Read): React.CSSProperties => ({ backgroundColor: ink(read), borderColor: ink(read) })
    const segmentClass = scope.styles.add({ light: segment(light), dark: segment(dark), print: segment(print) })
    const dotClass = scope.styles.add({
      light: dot(light),
      dark: dot(dark),
      print: { ...dot(print), width: '0', height: '0', borderWidth: px(ornamentDot / 2), borderStyle: 'solid' },
    })
    const segmentCell = (
      <Column style={{ ...lineCell, verticalAlign: 'middle' }}>
        <div className={segmentClass} style={{ ...lineCell, height: 0, borderTopWidth: px(borderPx[1]), borderTopStyle: 'solid', ...segment(light) }}>
          &nbsp;
        </div>
      </Column>
    )
    // min(35% of the column, --size-px-13), centred.
    const width = Math.min(scope.width * 0.35, 240)
    return (
      <Row width={Math.round(width)} style={{ width: '35%', maxWidth: px(width), margin: '0 auto' }}>
        {segmentCell}
        <Column width={ornamentDot + 2 * ornamentGap} style={{ ...lineCell, padding: `0 ${px(ornamentGap)}`, width: px(ornamentDot) }}>
          <div className={dotClass} style={{ ...lineCell, width: px(ornamentDot), height: px(ornamentDot), borderRadius: '50%', ...dot(light) }}>
            &nbsp;
          </div>
        </Column>
        {segmentCell}
      </Row>
    )
  }

  const line = (read: Read): React.CSSProperties =>
    variant === 'doubleHair' ? { borderTopColor: ink(read), borderBottomColor: ink(read) } : { borderTopColor: ink(read) }
  const className = scope.styles.add({ light: line(light), dark: line(dark), print: line(print) })
  const rule = `${px(borderPx[1])} solid`
  return (
    <Hr
      aria-hidden="true"
      className={className}
      style={{
        width: '100%',
        margin: 0,
        border: 'none',
        borderTop: `${rule} ${line(light).borderTopColor}`,
        ...(variant === 'doubleHair'
          ? { height: px(doubleHairGap), borderBottom: `${rule} ${line(light).borderBottomColor}` }
          : { height: 0 }),
        boxSizing: 'content-box',
      }}
    />
  )
}
