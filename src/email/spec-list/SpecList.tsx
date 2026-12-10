import * as React from 'react'
import { Section, markAsElement } from 'react-email'

import { emailScope, expandEmail } from '../../utils/email/expand'
import { componentNode, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { LeaderLine } from './leader'

/** Props for SpecList: the color axes and the items. */
export interface SpecListProps {
  /** Primary Radix scale: labels, leaders and values. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: unused. Never defaulted. */
  secondary?: RadixScale
  id?: string
  /** `SpecListItem`s. */
  children?: React.ReactNode
}

/** Props for SpecListItem: the label and the value. */
export interface SpecListItemProps {
  /** The caps label (`type-label`); author it in sentence case. */
  label: React.ReactNode
  /** The value, in lining tabular figures. */
  children?: React.ReactNode
}

/** The list's row gap (spec-list.module.css `.base`, --size-px-2). */
const rowGap = sizePx[2]

/** The scopes SpecList reads its items in: there an item hands its props up instead of rendering. */
const collecting = new WeakSet<EmailScope>()

/** A SpecListItem read by its SpecList. Never rendered: an item outside a SpecList renders as a list of one. */
function SpecListPart(_props: { label: React.ReactNode; children?: React.ReactNode }): React.ReactNode {
  throw new Error('@fairgarden/design email: a SpecListItem renders only inside an <Email>.')
}
markAsElement(SpecListPart)

function readItems(node: React.ReactNode, items: SpecListItemProps[] = []): SpecListItemProps[] {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement<SpecListItemProps>(child)) return
    if (child.type === SpecListPart) items.push(child.props)
    else readItems(child.props.children, items)
  })
  return items
}

/**
 * The leader list (§8.3; the §12.7 leader sheet) in email: label, a dotted
 * leader, then the value right-aligned in tabular figures; receipt details,
 * prices, dimensions. Labels are `type-label` in `--role-muted` (one weight
 * lighter in dark scopes [D170]), the leader `--role-rule`, values
 * `--primary12`, resolved where the list sits [D148].
 *
 * Each pair is its own row of cells, so each leader starts at its own label
 * and ends at its own value, on the label's baseline. Unlike the web, the
 * dots are the client's dotted border (square, on a 2 px pitch, not the
 * web's round ones on 3 px), and neither text wraps: a table can't shrink a
 * text around a leader, so keep pairs short (an address belongs in Text).
 * Inside a field, below 480 px the label stacks over its value and the
 * leader drops, as the web does under 320 px of the list's width.
 */
export function SpecList(props: SpecListProps) {
  const { primary, secondary, id, children } = props
  const scope = emailScope(props)
  const reading: EmailScope = { ...scope }
  collecting.add(reading)
  const items = readItems(expandEmail(children, reading))
  const { light, dark, print } = resolve(scope, componentNode(scope, { primary, secondary }))

  const labelPaint = (read: Read): React.CSSProperties => ({ ...typeStyle('label', read, true), color: read('--role-muted') })
  const valuePaint = (read: Read): React.CSSProperties => ({
    ...typeStyle('bodyUi', read),
    color: read('--primary12'),
    fontVariantNumeric: 'lining-nums tabular-nums',
    // The reset's wrapping of a `dd`, for the stacked value.
    textWrap: 'pretty',
    overflowWrap: 'break-word',
  }) as React.CSSProperties
  const labelClass = scope.styles.add({ light: labelPaint(light), dark: labelPaint(dark), narrow: typeNarrow('label'), print: labelPaint(print) })
  const valueClass = scope.styles.add({ light: valuePaint(light), dark: valuePaint(dark), narrow: typeNarrow('bodyUi'), print: valuePaint(print) })
  // Only a field leaves the list under 320 px at 360 px (328 px less the field's padding and edge).
  const stack = scope.value.kind === 'field'

  return (
    <Section id={id} style={{ width: '100%' }}>
      {items.map((item, index) => {
        const line = (
          <LeaderLine
            key={index}
            scope={scope}
            label={{ content: item.label, style: labelPaint(light), className: labelClass }}
            value={{ content: item.children, style: valuePaint(light), className: valueClass }}
            ink={{ light: light('--role-rule'), dark: dark('--role-rule'), print: print('--role-rule') }}
            stack={stack}
          />
        )
        return index === 0 ? line : (
          <Section key={index} style={{ paddingTop: px(rowGap) }}>
            {line}
          </Section>
        )
      })}
    </Section>
  )
}

/**
 * One pair: "Label ········ Value". The leader stops `--size-px-2` short of
 * each text and sits on the label's baseline. On its own it renders as a
 * list of one.
 */
export function SpecListItem(props: SpecListItemProps) {
  if (collecting.has(emailScope(props))) return <SpecListPart label={props.label}>{props.children}</SpecListPart>
  return (
    <SpecList>
      <SpecListItem {...props} />
    </SpecList>
  )
}
