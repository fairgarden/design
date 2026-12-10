import * as React from 'react'

import { iconPathsByWeight, iconTierWeights, iconViewBox, type IconName, type IconTier } from '../../icons/paths'

/** The icon tiers' sizes (§6.10): inline 16 px, tag 20 px, block 36 px. */
export const glyphPx: Record<IconTier, number> = { inline: 16, tag: 20, block: 36 }

/**
 * A Material Symbols glyph as inline SVG, as Icon draws it: its tier's
 * calibrated rest weight [D166], filled in `currentColor`, hidden from
 * assistive technology. Gmail and Outlook on Windows drop inline SVG, so no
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
      <path d={iconPathsByWeight[iconTierWeights[tier].rest][name]} />
    </svg>
  )
}
