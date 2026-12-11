import * as React from 'react'
import { Section } from 'react-email'

import type { PrimaryScale, RadixScale } from '../../utils/scales'
import type { FieldPreset, PageGroundPreset } from '../../utils/presets'
import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { groundEmailScope, resolve, type Read } from '../../utils/email/scope'
import { borderPx, px, radiusPx, sizePx, spaceMargin, VIEWPORT } from '../../utils/email/tokens'

interface GroundCommonProps {
  /** Override the preset's primary. Inside tinted or solid scopes, only a pairing §2's matrix verifies [D128]. */
  primary?: PrimaryScale
  /** Override the preset's secondary. */
  secondary?: RadixScale
  /** Override the scope's action scale. */
  action?: RadixScale
  /** Styles for the band's or field's own cell, after the ground's. */
  style?: React.CSSProperties
  children?: React.ReactNode
}

interface GroundBandProps {
  /**
   * `band` (default): a full-width section of the email, its seam drawn top
   * and bottom (visible only on the night band in dark mode [D179]).
   * `field`: an inset, fixed-mode surface with a radius and a `--primary12`
   * edge, inside a Section.
   */
  kind?: 'band'
  /**
   * A page ground (`paper` default, `white`, or a pastel), which follows the
   * mode, or `night`, always dark, for the footer [D176, D177].
   */
  preset?: PageGroundPreset | 'night'
  framed?: never
}

interface GroundFieldProps {
  kind: 'field'
  /** A field [D177]: `forest`, `royal`, `brick` (always dark) or `leaf`, `amber`, `clay`, `pink` (always light). */
  preset: FieldPreset
  /** The one framed feature field: the feature radius and a `--border-size-2` edge [D95]. Default `false`. */
  framed?: boolean
}

/** Props for Ground: the kind and its preset, the scale overrides. */
export type GroundProps = GroundCommonProps & (GroundBandProps | GroundFieldProps)

/** `--fgd-radius-feature`: a seventh of the frame's container, at most 64 px. */
function featureRadius(width: number): number {
  return Math.min(width / 7, sizePx[9])
}

/**
 * The ground scope (§1.11.5) for email: a band is a full-width table row
 * painted with its ground; a field is an inset surface with its edge, radius
 * and `--fgd-space-margin` padding. Its components resolve their roles in
 * its scope, as on the web: on `night` an outline Button takes the dark map,
 * on `leaf` the action becomes the ink pill. Fixed-mode grounds paint the
 * same in both modes; page grounds follow the reader's.
 *
 * In print (utils/print.css, ground.module.css) every ground is white: a
 * band prints its seam, black, top and bottom, the ground-change rule; a
 * field keeps its edge, black, and drops its padding with
 * `--fgd-space-margin`. Printed in color, grounds keep their light fills.
 */
export function Ground(props: GroundProps) {
  const { kind = 'band', preset, framed, primary, secondary, action, style, children } = props
  const parent = emailScope(props)
  const { scope } = groundEmailScope(parent, { preset, kind, framed, primary, secondary, action })
  const { light, dark, print } = resolve(scope)
  const inner = <ScopeChildren scope={scope}>{children}</ScopeChildren>

  if (kind === 'field') {
    const edge = framed ? borderPx[2] : borderPx[1]
    const contentWidth = (width: number, margin: number) => width - 2 * margin
    const radius = framed
      ? {
          wide: featureRadius(contentWidth(scope.width, spaceMargin.wide)),
          narrow: featureRadius(contentWidth(VIEWPORT.narrow, spaceMargin.narrow)),
        }
      : { wide: radiusPx['2-25'], narrow: radiusPx['2-25'] }
    const paint = (read: Read) => ({
      backgroundColor: read('--role-ground'),
      color: read('--primary12'),
      borderColor: read('--role-edge'),
    })
    const className = scope.styles.add({
      light: paint(light),
      dark: paint(dark),
      print: paint(print),
      narrow: radius.narrow !== radius.wide ? { borderRadius: px(radius.narrow) } : undefined,
    })
    // The padding is --fgd-space-margin, 0 in print.
    const cell = scope.styles.add({ light: { padding: px(spaceMargin.wide) }, narrow: { padding: px(spaceMargin.narrow) }, print: { padding: '0' } })
    // React Email's Section: the surface on its table, the padding on its cell.
    return (
      <Section
        className={className}
        tdClassName={cell}
        data-ground={preset}
        style={{
          ...paint(light),
          width: '100%',
          borderCollapse: 'separate',
          padding: px(spaceMargin.wide),
          borderWidth: px(edge),
          borderStyle: 'solid',
          borderRadius: px(radius.wide),
          ...style,
        }}
      >
        {inner}
      </Section>
    )
  }

  const paint = (read: Read) => ({
    backgroundColor: read('--role-ground'),
    color: read('--primary12'),
    borderTopColor: read('--role-seam'),
    borderBottomColor: read('--role-seam'),
  })
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), print: paint(print) })
  return (
    <Section
      className={className}
      data-ground={preset ?? 'paper'}
      style={{
        ...paint(light),
        width: '100%',
        borderTopWidth: px(borderPx[1]),
        borderTopStyle: 'solid',
        borderBottomWidth: px(borderPx[1]),
        borderBottomStyle: 'solid',
        ...style,
      }}
    >
      {inner}
    </Section>
  )
}
