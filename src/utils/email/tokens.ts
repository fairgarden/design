/*
 * The non-color tokens the email components read (tokens.css, Open Props),
 * as numbers: an email client resolves no custom properties. Each value
 * restates its token; change both together (as utils/tokens.ts does for the
 * tokens Base UI takes as numbers).
 *
 * The email's viewport: an email lays out as the web does at a 600 px
 * viewport (its column, `EMAIL_WIDTH`), and below 480 px (`--sm-n-above`,
 * where the web's page margin narrows: a phone) as the web does at 360 px,
 * through the narrow media query. Tokens that follow the viewport take those
 * two values: the fluid type sizes (360 → 1024 px), the page margin and the
 * section space.
 */

/** The email's column: its width, and the viewport its layout reads. */
export const EMAIL_WIDTH = 600

/** Below `--sm-n-above` (480 px) the email takes its narrow (phone) values. */
export const NARROW_MEDIA = 'only screen and (max-width: 479px)'

/** Below `--xs-n-above` (360 px), the stack guard [D73]: what fits a 360 px phone but not a 320 px one stacks. */
export const GUARD_MEDIA = 'only screen and (max-width: 359px)'

/** The narrowest viewport supported [D73], in px. */
export const VIEWPORT_MINIMUM = 320

/** The viewport widths the two layouts read. */
export const VIEWPORT = { wide: EMAIL_WIDTH, narrow: 360 } as const

/** A value at each of the email's two widths. */
export interface Responsive<T> {
  wide: T
  narrow: T
}

/** Open Props --size-px-* and the system's in-between steps (tokens.css), in px. */
export const sizePx = {
  1: 4,
  2: 8,
  '2-5': 12,
  3: 16,
  4: 20,
  5: 24,
  6: 28,
  7: 32,
  '7-5': 40,
  8: 48,
  '8-5': 56,
  9: 64,
  10: 80,
  11: 120,
} as const

/** Open Props --border-size-* and the in-between steps, in px. */
export const borderPx = {
  1: 1,
  '1-25': 1.25,
  '1-5': 1.5,
  2: 2,
  '2-25': 3,
  '2-75': 4,
  3: 5,
  '3-5': 8,
} as const

/** Radii, in px: Open Props --radius-1, --radius-2 and --radius-3, and the system's steps. `round` is --radius-round. */
export const radiusPx = {
  0: 0,
  1: 2,
  2: 5,
  '2-25': 8,
  '2-75': 12,
  3: 16,
  '3-25': 20,
  round: 9999,
} as const

/**
 * `--fgd-space-margin` (16 px; 24 from `--sm-n-above`, 480 px): the inset of
 * the email's column on each side.
 */
export const spaceMargin: Responsive<number> = { wide: sizePx[5], narrow: sizePx[3] }

/** `--fgd-space-section` (56 px below `--lg-n-above`): the space above and below a section. */
export const spaceSection: Responsive<number> = { wide: sizePx['8-5'], narrow: sizePx['8-5'] }

/** `--fgd-size-control-md` and `--fgd-size-control-xl`, in px. */
export const controlPx = { md: 40, xl: 56 } as const

/**
 * A fluid size token, `clamp(min, min + (max − min) × (100vw − 22.5rem) /
 * 41.5rem, max)`: its value at the email's two viewports, in px.
 */
export function fluid(minPx: number, maxPx: number): Responsive<number> {
  const at = (viewport: number) => {
    const value = minPx + ((maxPx - minPx) * (viewport - 360)) / 664
    return Math.min(Math.max(value, minPx), maxPx)
  }
  return { wide: at(VIEWPORT.wide), narrow: at(VIEWPORT.narrow) }
}

/** `px` with at most six decimals: a fluid size keeps its precision, so lengths in `em` of it compute as on the web. */
export function px(value: number): string {
  return `${Math.round(value * 1e6) / 1e6}px`
}
