import * as React from 'react'
import { Column, Row } from 'react-email'

import type { EmailScope } from '../../utils/email/scope'
import { borderPx, px, sizePx, spaceMargin, VIEWPORT, VIEWPORT_MINIMUM } from '../../utils/email/tokens'
import { typeRoles, type TypeRole } from '../../utils/email/type'

/** Where a leader line stacks: nowhere, below 360 px (`guard`), below 480 px (`true`) or at every width (`always`). */
export type Stacks = boolean | 'guard' | 'always'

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
 * web does under 320 px of its list; with `stack="guard"` it does below
 * 360 px, and with `stack="always"` at every width (`stacks` says which a
 * pair needs).
 */
export function LeaderLine(props: {
  scope: EmailScope
  label?: LeaderText
  value: LeaderText
  ink: { light: string; dark: string; print: string }
  stack?: Stacks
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
  const stacked = (style: React.CSSProperties) => (stack ? scope.styles.add({ light: {}, [stack === 'guard' ? 'guard' : 'narrow']: style }) : undefined)
  const leaderClass = stacked({ display: 'none' })
  const labelClass = [label?.className, stacked({ display: 'block', whiteSpace: 'normal' })]
  const valueClass = [value.className, stacked({ display: 'block', whiteSpace: 'normal', textAlign: 'left', paddingTop: px(sizePx[1]) })]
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

/** `node`'s text, through its elements. */
function textOf(node: React.ReactNode): string {
  let text = ''
  React.Children.forEach(node, (child) => {
    if (typeof child === 'string' || typeof child === 'number') text += String(child)
    else if (React.isValidElement<{ children?: React.ReactNode }>(child)) text += textOf(child.props.children)
  })
  return text
}

/**
 * How far characters advance the line, in hundredths of an em: the wider of
 * the UI face's (Figtree, its digits tabular) and Arial's, which many
 * clients that load no webfont show.
 */
const advances = new Map(
  (
    [
      [23, 'il'],
      [28, " j.,:;'’!|I"],
      [34, 'r·'],
      [38, 'ft()'],
      [42, '-/'],
      [50, 'ksxz“”'],
      [54, 'cvy'],
      [56, 'aehnuJ$–'],
      [59, 'bdgopq'],
      [62, '0123456789FLT'],
      [64, '#+Z'],
      [67, 'EPSXY'],
      [72, 'ABCDKRUV&'],
      [78, 'wGHNOQ'],
      [85, 'mM'],
      [100, 'W%@—'],
    ] as const
  ).flatMap(([advance, characters]) => [...characters].map((character) => [character, advance / 100] as const))
)

/** Chinese, Japanese and Korean characters, about a full em each. */
const fullWidth = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\uff01-\uff60]/u

/** About how wide `node`'s text sets on one line in `role`, at a size of 1 px. */
function ems(node: React.ReactNode, role: TypeRole): number {
  const { uppercase, tracking = 0 } = typeRoles[role]
  const text = uppercase ? textOf(node).toUpperCase() : textOf(node)
  let width = 0
  for (const character of text) {
    // Any other letter (an accented one, another alphabet's) is about a capital or a small letter wide.
    width += tracking + (advances.get(character) ?? (fullWidth.test(character) ? 1 : character === character.toLowerCase() ? 0.59 : 0.72))
  }
  return width
}

/**
 * Where a label and value have to stack: where they don't fit on one leader
 * line, with the leader's least length and its trails, by an estimate from
 * their characters. `always` when they don't fit the email's column
 * (552 px), `true` when they don't fit a 360 px phone's (328 px), `guard`
 * when they fit that but not a 320 px one's (288 px), else `false`.
 */
export function stacks(label: { content: React.ReactNode; role: TypeRole } | undefined, value: { content: React.ReactNode; role: TypeRole }): Stacks {
  const texts = [label, value].flatMap((text) => (text ? [{ ems: ems(text.content, text.role), size: typeRoles[text.role].size }] : []))
  const fits = (viewport: number, size: 'wide' | 'narrow') =>
    texts.reduce((width, text) => width + text.ems * text.size[size], minimum + 2 * trail) <= viewport - 2 * spaceMargin[size]
  if (!fits(VIEWPORT.wide, 'wide')) return 'always'
  if (!fits(VIEWPORT.narrow, 'narrow')) return true
  return fits(VIEWPORT_MINIMUM, 'narrow') ? false : 'guard'
}
