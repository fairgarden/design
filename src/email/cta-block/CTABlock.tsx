import * as React from 'react'
import { Column, Heading, Row, Section } from 'react-email'

import { emailScope, ScopeChildren } from '../../utils/email/expand'
import { Paragraph as Text } from '../../utils/email/paragraph'
import { componentNode, groundEmailScope, resolve, type EmailScope, type Read } from '../../utils/email/scope'
import { borderPx, px, radiusPx, sizePx } from '../../utils/email/tokens'
import { typeNarrow, typeStyle, type TypeRole } from '../../utils/email/type'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { Button } from '../button/Button'

/** An action: title-case label, authored [D160], and where it goes. */
export interface CTAAction {
  /** Verb plus object, title case: "Give to the Spring Appeal". */
  label: string
  /** Where it goes: every email action is a link. */
  href: string
}

/** The saturated campaign field's presets [D177, D180]. */
export type CTASaturatedField = 'amber' | 'leaf' | 'clay' | 'royal' | 'brick'

/** The deep field's presets: `forest`, or `royal` (the companion of tide and heather) [D177]. */
export type CTADeepField = 'forest' | 'royal'

interface CTABlockCommonProps {
  /** The headline, `type-h2`, centered, ≤ 4 lines. */
  headline: React.ReactNode
  /** The headline's level. Default `2`. */
  headingLevel?: 2 | 3
  /** The kicker (`type-kicker`, `--role-heading`), starting 15% of the column in while the headline centers. */
  kicker?: React.ReactNode
  /** An optional support line, `type-body` in `--primary12`, ≤ 45ch. */
  support?: React.ReactNode
  /** The primary action: the `solid` pill at `--size-px-8` with a leading arrow. */
  action: CTAAction
  /** The optional outline twin, same height. */
  secondaryAction?: CTAAction
  /**
   * `patterned`: the headline takes `--primary12`, as over a pattern.
   * Always on for `sunburst` and `mission`. Default `false`.
   */
  patterned?: boolean
  /** Primary Radix scale: text and the outline twin. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: PrimaryScale
  /** Secondary Radix scale: kicker and unpatterned headline. Never defaulted. */
  secondary?: RadixScale
}

interface CTABlockPageProps extends CTABlockCommonProps {
  /**
   * `sunburst` (default): kicker, centered serif headline, arrow pill, on the
   * band's page ground. `mission`: the same, its kicker centered.
   * `saturated`: the campaign field, one ink. `deep`: a `forest` or `royal`
   * field with the pill and its outline twin.
   */
  kind?: 'sunburst' | 'mission'
  field?: never
}

interface CTABlockSaturatedProps extends CTABlockCommonProps {
  kind: 'saturated'
  /** The campaign field: `amber` (default), `leaf`, `clay`, `royal` or `brick`. */
  field?: CTASaturatedField
}

interface CTABlockDeepProps extends CTABlockCommonProps {
  kind: 'deep'
  /** The deep field: `forest` (default) or `royal`. */
  field?: CTADeepField
}

/** Props for CTABlock: the kind (with its field for the field kinds), the headline and its companions, the actions and the color axes. */
export type CTABlockProps = CTABlockPageProps | CTABlockSaturatedProps | CTABlockDeepProps

/** `--size-content-2` (45ch) of the support line's `type-body`: Source Serif 4's 0 is 9 px at the email's sizes. */
const supportMeasure = 405

/**
 * The actions as the web's wrapping flex row, centered, --size-px-2-5 apart
 * both ways: inline blocks between zero-size spaces that `word-spacing`
 * widens to the gap (a space at a line's end is dropped, so a wrapped line
 * stays centered), each block the gap below the line above (the first
 * line's is taken off the space above the row).
 */
function Actions({ above, children }: { above: number; children: React.ReactNode[] }) {
  const gap = sizePx['2-5']
  return (
    <Section style={{ paddingTop: px(above - gap), textAlign: 'center', fontSize: '0', lineHeight: '0', wordSpacing: px(gap) }}>
      {children.map((child, index) => (
        <React.Fragment key={index}>
          {index > 0 ? ' ' : null}
          <span style={{ display: 'inline-block', verticalAlign: 'top', marginTop: px(gap), wordSpacing: 'normal' }}>{child}</span>
        </React.Fragment>
      ))}
    </Section>
  )
}

/**
 * The CTA block (§11.10) in email: a donation appeal or the email's one
 * closing invitation. The kicker, the centered serif headline, the support
 * line and the `solid` pill (an email Button, `lg`, with its leading arrow)
 * with an optional `outline` twin, in the web CTABlock's type, inks and
 * gaps; the saturated and deep kinds sit on their CTA field (a fixed-mode
 * Ground field, `--radius-3-25`, `--size-px-7` of padding, its edge in
 * `--role-edge`), resolved in that field's scope [D177, D178].
 *
 * What email can't draw is left out: the `sunburst` pattern and any other
 * `decor`, the kicker's `ornament-trail` (so `trail` is gone, and the
 * kicker starts at 15% as on the web with no trail), and the `mission`
 * blob mount (`mount`). `framed` (the dashed crop-mark box) is left out. The
 * deep kind's 7 / 5 split needs a 768 px container, wider than an email: it
 * stacks centered, as the web does below that. The actions wrap as they
 * fit. Actions are links: `onClick` has no email equivalent, nor have the
 * `section` props.
 *
 * In print (cta-block.module.css) the block is kept whole on a page; the
 * page-ground kinds print between two `--border-size-1` `--primary12`
 * rules, `--size-px-5` in; a CTA field prints white in its black edge; the
 * actions print "Label (URL)".
 */
export function CTABlock(props: CTABlockProps) {
  const { kind = 'sunburst', field, headline, headingLevel = 2, kicker, support, action, secondaryAction, patterned, primary, secondary } = props
  const scope = emailScope(props)
  const section = componentNode(scope, { primary, secondary })
  const outer: EmailScope = { ...scope, chain: [...scope.chain, section] }
  const isField = kind === 'saturated' || kind === 'deep'
  const preset = isField ? (field ?? (kind === 'deep' ? 'forest' : 'amber')) : undefined
  const inner = preset != null ? groundEmailScope(outer, { preset, kind: 'field' }).scope : outer
  const { light, dark, print } = resolve(inner)

  /** A text part in its role and ink. */
  const textPart = (role: TypeRole, ink: string) => {
    const paint = (read: Read): React.CSSProperties => ({ ...typeStyle(role, read), color: read(ink) })
    return {
      className: scope.styles.add({ light: paint(light), dark: paint(dark), print: paint(print), narrow: typeNarrow(role, light) }),
      style: paint(light),
    }
  }

  // The kicker: centered for mission and saturated, else 15% of the column in; --size-px-8-5 above the headline.
  let kickerNode: React.ReactNode = null
  if (kicker != null) {
    const part = textPart('kicker', '--role-heading')
    const text = (
      <Text className={part.className} style={{ ...part.style, margin: 0, textAlign: 'left', textWrap: 'pretty', overflowWrap: 'break-word' } as React.CSSProperties}>
        {kicker}
      </Text>
    )
    kickerNode =
      kind === 'mission' || kind === 'saturated' ? (
        <Row align="center" width={undefined} style={{ width: 'auto', margin: '0 auto' }}>
          <Column style={{ padding: 0, textAlign: 'left' }}>{text}</Column>
        </Row>
      ) : (
        <Row>
          <Column width="15%" style={{ width: '15%', padding: 0 }} />
          <Column style={{ padding: 0, textAlign: 'left' }}>{text}</Column>
        </Row>
      )
  }

  // The headline in --primary12 over a pattern, else --role-heading; balanced, as every heading is (reset.css).
  const head = textPart('h2', patterned === true || kind === 'sunburst' || kind === 'mission' ? '--primary12' : '--role-heading')
  const supportPart = support != null ? textPart('body', '--primary12') : null

  const actions = [
    <Button key="action" href={action.href} variant="solid" size="lg" icon="arrow_forward">
      {action.label}
    </Button>,
    ...(secondaryAction
      ? [
          <Button key="secondary" href={secondaryAction.href} size="lg">
            {secondaryAction.label}
          </Button>,
        ]
      : []),
  ]

  // Every slot sits in the inner scope (the field's, or the block's own scales), so a component in it reads that scope's roles.
  const content = (
    <ScopeChildren scope={inner}>
      {kickerNode}
      <Heading
        as={headingLevel === 3 ? 'h3' : 'h2'}
        className={head.className}
        style={{
          ...head.style,
          margin: 0,
          marginTop: kicker != null ? px(sizePx['8-5']) : 0,
          textAlign: 'center',
          textWrap: 'balance',
          overflowWrap: 'break-word',
        } as React.CSSProperties}
      >
        {headline}
      </Heading>
      {supportPart != null ? (
        <Text
          className={supportPart.className}
          style={{
            ...supportPart.style,
            maxWidth: px(supportMeasure),
            margin: `${px(sizePx[5])} auto 0`,
            textAlign: 'center',
            textWrap: 'pretty',
            overflowWrap: 'break-word',
          } as React.CSSProperties}
        >
          {support}
        </Text>
      ) : null}
      {/* Text → actions --size-px-7. */}
      <Actions above={sizePx[7]}>{actions}</Actions>
    </ScopeChildren>
  )

  if (preset == null) {
    // In print the block sits between two rules, --size-px-5 in.
    const rules = (read: Read): React.CSSProperties => ({ borderTopColor: read('--primary12'), borderBottomColor: read('--primary12') })
    const edge = `${px(borderPx[1])}`
    return (
      <Section
        className={scope.styles.add({
          light: rules(light),
          dark: rules(dark),
          print: { ...rules(print), borderTopWidth: edge, borderTopStyle: 'solid', borderBottomWidth: edge, borderBottomStyle: 'solid', breakInside: 'avoid' },
        })}
        tdClassName={scope.styles.add({ light: {}, print: { paddingTop: px(sizePx[5]), paddingBottom: px(sizePx[5]) } })}
        style={{ textAlign: 'center' }}
      >
        {content}
      </Section>
    )
  }

  // The CTA field: inset, never full-bleed; --radius-3-25, --size-px-7 of padding, the field's --primary12 edge.
  const paint = (read: Read): React.CSSProperties => ({
    backgroundColor: read('--role-ground'),
    color: read('--primary12'),
    borderColor: read('--role-edge'),
  })
  return (
    <Section
      className={scope.styles.add({ light: paint(light), dark: paint(dark), print: { ...paint(print), breakInside: 'avoid' } })}
      data-ground={preset}
      style={{
        ...paint(light),
        width: '100%',
        borderCollapse: 'separate',
        borderWidth: px(borderPx[1]),
        borderStyle: 'solid',
        borderRadius: px(radiusPx['3-25']),
        padding: px(sizePx[7]),
        textAlign: 'center',
      }}
    >
      {content}
    </Section>
  )
}
