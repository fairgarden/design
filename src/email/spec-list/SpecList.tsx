import * as React from 'react'
import { Section, markAsElement } from 'react-email'

import { emailScope, expandEmail } from '../../utils/email/expand'
import {
  collectingScope,
  componentNode,
  ownAttributes,
  resolve,
  writtenElsewhere,
  type EmailScope,
  type Read,
} from '../../utils/email/scope'
import { px, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { LeaderLine, stacks } from './leader'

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

/** The chains of the scopes SpecList reads its items in: there an item hands its props up instead of rendering. */
const collecting = new WeakSet<EmailScope['chain']>()

/** An item as its SpecList reads it, with the scope it was written in. */
type ReadItem = SpecListItemProps & { written: EmailScope }

/** A SpecListItem read by its SpecList. Never rendered: an item outside a SpecList renders as a list of one. */
function SpecListPart(_props: ReadItem): React.ReactNode {
  throw new Error('@fairgarden/design email: a SpecListItem renders only inside an <Email>.')
}
markAsElement(SpecListPart)

function readItems(node: React.ReactNode, items: ReadItem[] = []): ReadItem[] {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement<ReadItem>(child)) return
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
 * web's round ones on 3 px), and neither text wraps on a leader line: a
 * table can't shrink a text around a leader. A pair too long for one line
 * (a date and time, a place) stacks, label over value with no leader, where
 * it doesn't fit: below 360 px, below 480 px, or at every width; so a long
 * pair never widens the email on a phone. Inside a field every pair stacks
 * below 480 px, as the web does under 320 px of the list's width.
 */
export function SpecList(props: SpecListProps) {
  const { primary, secondary, id, children } = props
  const scope = emailScope(props)
  const reading = collectingScope(scope)
  collecting.add(reading.chain)
  const items = readItems(expandEmail(children, reading))

  const labelPaint = (read: Read): React.CSSProperties => ({ ...typeStyle('label', read, true), color: read('--role-muted') })
  const valuePaint = (read: Read): React.CSSProperties => ({
    ...typeStyle('bodyUi', read),
    color: read('--primary12'),
    fontVariantNumeric: 'lining-nums tabular-nums',
    // The reset's wrapping of a `dd`, for the stacked value.
    textWrap: 'pretty',
    overflowWrap: 'break-word',
  }) as React.CSSProperties
  /** A pair's label, value and leader, painted in `at`: the list's scope, or an item's own. */
  const painted = (at: EmailScope) => {
    const { light, dark, print } = resolve(at, componentNode(at, { primary, secondary }))
    return {
      label: {
        style: labelPaint(light),
        className: at.styles.add({ light: labelPaint(light), dark: labelPaint(dark), narrow: typeNarrow('label', light), print: labelPaint(print) }),
      },
      value: {
        style: valuePaint(light),
        className: at.styles.add({ light: valuePaint(light), dark: valuePaint(dark), narrow: typeNarrow('bodyUi', light), print: valuePaint(print) }),
      },
      ink: { light: light('--role-rule'), dark: dark('--role-rule'), print: print('--role-rule') },
    }
  }
  const own = painted(scope)
  // Only a field leaves the list under 320 px at 360 px (328 px less the field's padding and edge).
  const inField = scope.value.kind === 'field'

  return (
    <Section id={id} style={{ width: '100%' }}>
      {items.map((item, index) => {
        const elsewhere = writtenElsewhere(item.written, scope)
        const at = elsewhere ? item.written : scope
        const { label, value, ink } = elsewhere ? painted(at) : own
        // A pair too long for one line stacks where it doesn't fit, as Table's leader rows do.
        const stack = stacks({ content: item.label, role: 'label' }, { content: item.children, role: 'bodyUi' })
        const pair = (
          <LeaderLine
            key={index}
            scope={at}
            label={{ content: item.label, ...label }}
            value={{ content: item.children, ...value }}
            ink={ink}
            stack={inField && stack !== 'always' ? true : stack}
          />
        )
        const line = elsewhere ? (
          <div key={index} {...ownAttributes(item.written, scope)}>
            {pair}
          </div>
        ) : (
          pair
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
  const scope = emailScope(props)
  if (collecting.has(scope.chain)) return <SpecListPart label={props.label} written={scope}>{props.children}</SpecListPart>
  return (
    <SpecList>
      <SpecListItem {...props} />
    </SpecList>
  )
}
