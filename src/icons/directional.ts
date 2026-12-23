import type { IconName } from './paths'

/** Glyphs that point along the inline axis, mirrored in right-to-left layouts (§6.10). */
export const directionalIcons: ReadonlySet<IconName> = new Set<IconName>([
  'arrow_forward',
  'chevron_left',
  'chevron_right',
  'open_in_new',
  'left_panel_close',
  'left_panel_open',
  'send',
  'undo',
])
