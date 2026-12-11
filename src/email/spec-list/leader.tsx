import * as React from 'react'
import { Column, Row } from 'react-email'

import type { EmailScope } from '../../utils/email/scope'
import { borderPx, px, sizePx, spaceMargin, VIEWPORT } from '../../utils/email/tokens'
import { typeRoles, type TypeRole } from '../../utils/email/type'

/** One text of a leader line: its content, inline style and class. */
export interface LeaderText {
  content: React.ReactNode
  style: React.CSSProperties
  className?: string
}

/*
 * The leader (spec-list.module.css `.item::before`): it stops --size-px-2
 * short of each text and is at least --size-px-5 long; its bottom edge sits
 * on the label's baseline, as an empty flex item's synthesized baseline
 * does. Here it is a cell's dotted --fgd-dot-fine bottom edge.
 */
const trail = sizePx[2]
const minimum = sizePx[5]

/**
 * A label, a dotted leader in `ink` (light, dark and print) and a right-aligned value on one
 * baseline (§8.3): a React Email Row whose leader Column takes the width
 * the texts leave. Email clients have no masks, so the leader is a dotted
 * border, the client's square dots on a 2 px pitch, not the web's round
 * ones on 3 px. A table can't shrink a text around a leader, so neither
 * text wraps: keep both short (amounts, dates, numbers), or a long pair
 * widens the email on a phone. (Letting the value wrap doesn't work: the
 * leader's full-width cell squeezes it to its longest word.) With `stack`,
 * below 480 px the label stacks over the value and the leader drops, as the
 * web does under 320 px of its list; with `stack="always"` it stacks at
 * every width (`fits` says which a pair needs).
 */
export function LeaderLine(props: {
  scope: EmailScope
  label?: LeaderText
  value: LeaderText
  ink: { light: string; dark: string; print: string }
  stack?: boolean | 'always'
}) {
  const { scope, label, value, ink, stack } = props
  if (stack === 'always') {
    // The label over the value, start-aligned, both wrapping: no leader.
    return (
      <>
        {label ? (
          <Row style={{ width: '100%' }}>
            <Column className={label.className} style={{ ...label.style, padding: 0, textAlign: 'left' }}>
              {label.content}
            </Column>
          </Row>
        ) : null}
        <Row style={{ width: '100%' }}>
          <Column className={value.className} style={{ ...value.style, padding: 0, paddingTop: label ? px(sizePx[1]) : 0, textAlign: 'left' }}>
            {value.content}
          </Column>
        </Row>
      </>
    )
  }
  const dots = scope.styles.add({
    light: { borderBottomColor: ink.light },
    dark: { borderBottomColor: ink.dark },
    print: { borderBottomColor: ink.print },
  })
  const leaderClass = stack ? scope.styles.add({ light: {}, narrow: { display: 'none' } }) : undefined
  const labelClass = stack ? [label?.className, scope.styles.add({ light: {}, narrow: { display: 'block', whiteSpace: 'normal' } })] : [label?.className]
  const valueClass = stack
    ? [value.className, scope.styles.add({ light: {}, narrow: { display: 'block', whiteSpace: 'normal', textAlign: 'left', paddingTop: px(sizePx[1]) } })]
    : [value.className]
  // After the texts' own styles: `text-wrap: pretty` would reset the wrap mode.
  const text: React.CSSProperties = { padding: 0, whiteSpace: 'nowrap', verticalAlign: 'baseline' }

  return (
    <Row style={{ width: '100%' }}>
      {label ? (
        <Column valign="baseline" className={labelClass.filter(Boolean).join(' ') || undefined} style={{ ...label.style, ...text, textAlign: 'left' }}>
          {label.content}
        </Column>
      ) : null}
      <Column
        width="100%"
        valign="baseline"
        aria-hidden="true"
        className={leaderClass}
        style={{ width: '100%', padding: `0 ${px(trail)}`, verticalAlign: 'baseline' }}
      >
        {/* No line box: the cell's baseline is its content's bottom, the dots' bottom edge. */}
        <div
          className={dots}
          style={{
            height: 0,
            minWidth: px(minimum),
            fontSize: 0,
            lineHeight: 0,
            borderBottomWidth: px(borderPx[1]),
            borderBottomStyle: 'dotted',
            borderBottomColor: ink.light,
          }}
        />
      </Column>
      <Column
        valign="baseline"
        className={valueClass.filter(Boolean).join(' ') || undefined}
        style={{ ...value.style, ...text, textAlign: 'right' }}
      >
        {value.content}
      </Column>
    </Row>
  )
}

/** The characters of `node`'s text, through its elements. */
function textLength(node: React.ReactNode): number {
  let length = 0
  React.Children.forEach(node, (child) => {
    if (typeof child === 'string' || typeof child === 'number') length += String(child).length
    else if (React.isValidElement<{ children?: React.ReactNode }>(child)) length += textLength(child.props.children)
  })
  return length
}

/** About how wide one character of a role sets, in ems: caps with their tracking wider than lowercase. */
function emsPerCharacter(role: TypeRole) {
  return typeRoles[role].uppercase ? 0.72 : 0.52
}

/**
 * Whether a label and value fit on one leader line in the email's column
 * (552 px, 328 px below 480 px), with the leader's least length and its
 * trails, by an estimate from their characters: `true`, `'wide'` (only at
 * the email's width: stack below 480 px) or `false` (stack at every width).
 */
export function fits(label: { content: React.ReactNode; role: TypeRole } | undefined, value: { content: React.ReactNode; role: TypeRole }): true | 'wide' | false {
  const width = (size: 'wide' | 'narrow') =>
    (label ? textLength(label.content) * emsPerCharacter(label.role) * typeRoles[label.role].size[size] : 0) +
    textLength(value.content) * emsPerCharacter(value.role) * typeRoles[value.role].size[size] +
    minimum +
    2 * trail
  if (width('wide') > VIEWPORT.wide - 2 * spaceMargin.wide) return false
  if (width('narrow') > VIEWPORT.narrow - 2 * spaceMargin.narrow) return 'wide'
  return true
}
