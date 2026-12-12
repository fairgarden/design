import * as React from 'react'

import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { componentNode, groundEmailScope, resolve, type Read } from '../../utils/email/scope'
import { borderPx, px, radiusPx, sizePx } from '../../utils/email/tokens'
import { typeRoles, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { StatusGlyph, statusScales, type Status } from '../../utils/StatusGlyph'

export type BadgeStatus = Status

type BadgeKindProps =
  | {
      /**
       * Omitted: the outline badge (`--border-size-1-5` `--primary12` edge and
       * label). `solid`: the pill badge, a step-9 fill of the secondary with
       * its edge and a contrast-ink label; on a scale with no step-9 text ink
       * (pink, red, crimson, gold, ruby, tomato) it takes the static fill.
       * `static`: the static fill, a `--secondary4` fill with a
       * `--secondary11` edge and a `--primary12` label (§10.11). `sticker`: a
       * nested paper face with a ring and bold caps, the same on every
       * ground; one per module.
       */
      variant?: 'solid' | 'static' | 'sticker'
      status?: never
      numeric?: false
    }
  | {
      variant?: never
      /**
       * The status badge: a §1.5.4 glyph plus the word (children), on the
       * status fill with a status edge. Sets `secondary` to the status scale.
       */
      status: BadgeStatus
      numeric?: false
    }
  | {
      variant?: never
      status?: never
      /** A count: a numeral in `type-data` in an outline pill at least 20 px wide. */
      numeric: true
    }

/** Props for Badge: the kind (variant, status or numeric), the color axes and the label. */
export type BadgeProps = BadgeKindProps & {
  /** Primary Radix scale: the outline, sticker and count inks. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the solid pill's fill (the accent or taxonomy scale). With `status`, the status scale replaces it unless passed. */
  secondary?: RadixScale
  /**
   * The status glyph's accessible name, for a badge whose own words don't
   * name the status. Default: none, since the word beside the glyph does.
   */
  statusLabel?: string
  /** The label, authored in sentence case (badges keep caps [D160]); at most three words. */
  children?: React.ReactNode
}

/** Scales with no step-9 text ink in a light scope (§1.4.7): a solid pill on them takes the static fill. */
const staticFillScales: ReadonlySet<RadixScale> = new Set<RadixScale>(['crimson', 'gold', 'pink', 'red', 'ruby', 'tomato'])

// badge.module.css `.base`: --size-px-5 tall, a --border-size-1-5 edge, --radius-round.
const height = sizePx[5]
const edge = borderPx['1-5']
const glyphSize = sizePx[3]

/**
 * The Badge (§10.11) in email: a static label in caps (`type-label`), 24 px
 * tall, `--radius-round`, in the web Badge's builds and colors, resolved
 * where it sits: an inline table span, centred on the line as the web's
 * inline-flex pill is, its label centred in it by a table cell.
 * The status glyph is inline SVG, which Gmail and Outlook on Windows drop:
 * the word carries the status. The web's `render` prop has no email
 * equivalent. In print the pill is its edge and label, black on white.
 */
export function Badge(props: BadgeProps) {
  const { variant, status, numeric, primary, secondary, statusLabel, children } = props
  const parent = emailScope(props)
  const sticker = variant === 'sticker'
  const kind = variant === 'solid' && secondary != null && staticFillScales.has(secondary) ? 'static' : variant

  // The sticker is its own face scope: a nested paper face, a light island on dark grounds [D144].
  const scope = sticker ? groundEmailScope(parent, { preset: 'paper', kind: 'face', primary }).scope : parent
  const { light, dark, print } = sticker
    ? resolve(scope)
    : resolve(scope, componentNode(scope, { primary, secondary: secondary ?? (status ? statusScales[status] : undefined) }))

  const paint = (read: Read): React.CSSProperties => {
    // The status badge [D141]: --role-status edge, --role-status-fill, the word in --role-status-text.
    if (status) return { borderColor: read('--role-status'), backgroundColor: read('--role-status-fill'), color: read('--role-status-text') }
    // The pill: --role-pill, its edge and --role-pill-label [D12, D118, D208].
    if (kind === 'solid') return { borderColor: read('--role-pill-edge'), backgroundColor: read('--role-pill'), color: read('--role-pill-label') }
    if (kind === 'static') return { borderColor: read('--secondary11'), backgroundColor: read('--secondary4'), color: read('--primary12') }
    if (sticker) return { borderColor: read('--primary12'), backgroundColor: read('--primary1'), color: read('--primary12') }
    return { borderColor: read('--primary12'), color: read('--primary12') }
  }
  // The label in type-label (bold caps on the sticker), the count in type-data.
  const role = numeric ? 'data' : 'label'
  const type = (read: Read): React.CSSProperties => ({
    ...typeStyle(role, read),
    ...(sticker ? { fontWeight: 700 } : null),
  })
  const className = scope.styles.add({
    light: { ...type(light), ...paint(light) },
    dark: { ...type(dark), ...paint(dark) },
    print: { ...type(print), ...paint(print) },
  })

  // --size-px-2-5 each side; the status badge --size-px-2 before its glyph; the count --size-px-2.
  const paddingLeft = status || numeric ? sizePx[2] : sizePx['2-5']
  const paddingRight = numeric ? sizePx[2] : sizePx['2-5']
  // The label's (or count's) line box, the role's leading: the line the glyph centres on.
  const line = typeRoles[role].size.wide * typeRoles[role].leading

  const glyphPaint = (read: Read): React.CSSProperties => ({
    color: read('--role-status'),
    fill: read('--role-status-fill'),
    stroke: read('--role-status-fill'),
  })
  const glyph = status ? (
    <StatusGlyph
      status={status}
      label={statusLabel}
      width={glyphSize}
      height={glyphSize}
      className={scope.styles.add({ light: glyphPaint(light), dark: glyphPaint(dark), print: glyphPaint(print) })}
      style={{
        ...glyphPaint(light),
        display: 'inline-block',
        width: px(glyphSize),
        height: px(glyphSize),
        // Centred on the label's line, as the flex row centres it; --size-px-1 to the word.
        verticalAlign: 'top',
        marginTop: px((line - glyphSize) / 2),
        marginRight: px(sizePx[1]),
        overflow: 'visible',
        strokeWidth: px(borderPx['1-5']),
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }}
    />
  ) : null

  const content = (
    <>
      {glyph}
      <span style={{ display: 'inline-block', verticalAlign: 'top', lineHeight: px(line) }}>{children}</span>
    </>
  )

  // A table cell centres the line in the pill's inner height, as the flex row does, whatever width the 1.5 px edge snaps to.
  return (
    <span
      className={className}
      style={{
        ...type(light),
        ...paint(light),
        display: 'inline-table',
        boxSizing: 'border-box',
        height: px(height),
        ...(numeric ? { minWidth: px(sizePx[4]) } : null),
        maxWidth: '100%',
        padding: `0 ${px(paddingRight)} 0 ${px(paddingLeft)}`,
        borderWidth: px(edge),
        borderStyle: 'solid',
        borderCollapse: 'separate',
        borderRadius: px(radiusPx.round),
        lineHeight: px(line),
        msoLineHeightRule: 'exactly',
        textAlign: 'center',
        whiteSpace: 'nowrap',
        verticalAlign: 'middle',
      } as React.CSSProperties}
    >
      <span style={{ display: 'table-cell', verticalAlign: 'middle' }}>
        {sticker ? <ScopeChildren scope={scope}>{content}</ScopeChildren> : content}
      </span>
    </span>
  )
}
