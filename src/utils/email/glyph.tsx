import * as React from 'react'

import { directionalIcons } from '../../icons/directional'
import { iconPathsByWeight, iconTierWeights, iconViewBox, type IconName, type IconTier } from '../../icons/paths'
import { emailScope } from './expand'

/** The icon tiers' sizes (§6.10): inline 16 px, tag 20 px, block 36 px. */
export const glyphPx: Record<IconTier, number> = { inline: 16, tag: 20, block: 36 }

/**
 * A Material Symbols glyph as inline SVG, as Icon draws it: its tier's
 * calibrated rest weight [D166], filled in `currentColor`, hidden from
 * assistive technology; an arrow or a chevron points the other way in
 * right-to-left text. Gmail and Outlook on Windows drop inline SVG, so no
 * email component lets a glyph carry meaning a word doesn't.
 */
export function Glyph(props: {
  name: IconName
  tier?: IconTier
  className?: string
  style?: React.CSSProperties
}) {
  const { name, tier = 'inline', className, style } = props
  const size = glyphPx[tier]
  // Flipped about the middle of the icons' 960-unit box.
  const flipped = directionalIcons.has(name) && emailScope(props).dir === 'rtl'
  return (
    <svg
      width={size}
      height={size}
      viewBox={iconViewBox}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: 'inline-block', width: size, height: size, ...style }}
    >
      <path d={iconPathsByWeight[iconTierWeights[tier].rest][name]} transform={flipped ? 'matrix(-1 0 0 1 960 0)' : undefined} />
    </svg>
  )
}
