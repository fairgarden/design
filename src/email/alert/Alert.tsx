import * as React from 'react'
import { Column, Row } from 'react-email'

import { emailScope } from '../../utils/email/expand'
import { componentNode, resolve, type Read } from '../../utils/email/scope'
import { borderPx, px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typePrint, typeRoles, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { StatusGlyph, statusScales, type Status } from '../../utils/StatusGlyph'

export type AlertStatus = Status

/** Props for Alert: the status, lead, message, action and color axes of the web Alert. */
export interface AlertProps {
  /**
   * Required by §10.20 (no default). Optional in the type only so a bare
   * `<Alert />` compiles; without it nothing renders.
   */
  status?: AlertStatus
  /** The `type-runin` word lead, e.g. "Payment declined." It runs into the message. */
  title?: React.ReactNode
  /** An optional action, normally one Button (`variant="outline"`, `size="md"`). */
  action?: React.ReactNode
  /**
   * The glyph's accessible name: the status word ("Error"). Pass `null` only
   * when the words beside it already say it.
   */
  statusLabel: string | null
  /** Primary Radix scale: the message ink. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: the bar and glyph. Omitted, the status scale (info indigo, success green, warning amber, danger red) [D129]. */
  secondary?: RadixScale
  /** The message, in `type-body-ui`. */
  children?: React.ReactNode
}

// alert.module.css: the --border-size-2-25 start bar, --size-px-3 from it; the glyph --size-px-4 wide.
const bar = borderPx['2-25']
const glyphSize = sizePx[4]

/** The glyph's height: the message's first line box (`block-size: 1lh`), the 20 px shape centred in it by its viewBox. */
function glyphHeight(width: 'wide' | 'narrow') {
  const { size, leading } = typeRoles.bodyUi
  return size[width] * leading
}

/**
 * The Alert (§10.20) [D110] in email: the inline status block on the
 * ground, never a tinted panel: a start bar and the §1.5.4 glyph in
 * `--role-status`, a `type-runin` word lead, the message in `type-body-ui`
 * `--primary12`, and an optional action below it. The glyph is inline SVG,
 * which Gmail and Outlook on Windows drop: the lead and message carry the
 * status. An email is not a live region, so the web's `role` (status,
 * alert) and `render` have no email equivalent. Renders nothing without a
 * status, or without a title or message.
 *
 * In print (alert.module.css) the bar, glyph and words print black and the
 * action drops: on paper it can't be pressed.
 */
export function Alert(props: AlertProps) {
  const { status, title, action, statusLabel, primary, secondary, children } = props
  const hasTitle = hasContent(title)
  const hasMessage = hasContent(children)
  if (status === undefined || (!hasTitle && !hasMessage)) return null

  const scope = emailScope(props)
  // The secondary is the status scale, so --role-status resolves to --secondary11 (--primary12 on saturated grounds) [D141, D155].
  const { light, dark, print } = resolve(scope, componentNode(scope, { primary, secondary: secondary ?? statusScales[status] }))

  const rootPaint = (read: Read): React.CSSProperties => ({ borderLeftColor: read('--role-status'), color: read('--primary12') })
  const message = (read: Read): React.CSSProperties => ({ ...typeStyle('bodyUi', read), color: read('--primary12') })
  // The status word: type-runin, --role-status-text (--primary12, or the status scale's step 12 on brick) [D173].
  const lead = (read: Read): React.CSSProperties => ({ fontFamily: read('--fgd-font-ui'), fontWeight: 700, color: read('--role-status-text') })
  // Shape and inner mark in --role-status, knockouts and the outline disc in --role-status-fill.
  const glyph = (read: Read): React.CSSProperties => ({
    color: read('--role-status'),
    fill: read('--role-status-fill'),
    stroke: read('--role-status-fill'),
  })

  const narrow = typeNarrow('bodyUi', light)
  const rootClass = scope.styles.add({ light: rootPaint(light), dark: rootPaint(dark), print: rootPaint(print) })
  const messageClass = scope.styles.add({ light: message(light), dark: message(dark), narrow, print: message(print) })
  const leadClass = scope.styles.add({ light: lead(light), dark: lead(dark), print: lead(print) })
  const glyphClass = scope.styles.add({
    light: glyph(light),
    dark: glyph(dark),
    narrow: { height: px(glyphHeight('narrow')) },
    // The message's first line, at its print size.
    print: { ...glyph(print), height: typePrint('bodyUi').lineHeight },
  })
  // The action can't be pressed on paper: it doesn't print.
  const actionClass = scope.styles.add({ light: {}, print: { display: 'none' } })

  return (
    <Row>
      <Column
        className={rootClass}
        style={{
          ...rootPaint(light),
          padding: 0,
          paddingLeft: px(sizePx[3]),
          borderLeftWidth: px(bar),
          borderLeftStyle: 'solid',
        }}
      >
        <Row>
          <Column width={glyphSize} valign="top" style={{ width: px(glyphSize), padding: 0, verticalAlign: 'top' }}>
            <StatusGlyph
              status={status}
              label={statusLabel}
              width={glyphSize}
              height={glyphHeight('wide')}
              className={glyphClass}
              style={{
                ...glyph(light),
                display: 'block',
                width: px(glyphSize),
                height: px(glyphHeight('wide')),
                overflow: 'visible',
                strokeWidth: px(borderPx['1-5']),
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
              }}
            />
          </Column>
          {/* --size-px-2 from the glyph; the action --size-px-2-5 below the message. */}
          <Column valign="top" className={messageClass} style={{ ...message(light), padding: 0, paddingLeft: px(sizePx[2]), verticalAlign: 'top' }}>
            {hasTitle ? (
              <strong className={leadClass} style={lead(light)}>
                {title}
              </strong>
            ) : null}
            {hasTitle && hasMessage ? ' ' : null}
            {children}
            {hasContent(action) ? (
              <Row className={actionClass}>
                <Column style={{ padding: 0, paddingTop: px(sizePx['2-5']) }}>{action}</Column>
              </Row>
            ) : null}
          </Column>
        </Row>
      </Column>
    </Row>
  )
}

/** True when a node would render something visible. */
function hasContent(node: React.ReactNode): boolean {
  return React.Children.toArray(node).some((child) => child !== '')
}
