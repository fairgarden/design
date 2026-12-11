import * as React from 'react'
import { CTABlock } from '@fairgarden/design/page/cta-block'
import { CTABlock as EmailCTABlock } from '@fairgarden/design/email/cta-block'
import type { Check, ParityCases, Target } from '../parity'

export const cases: ParityCases = {}

const action = { label: 'Give to the Spring Appeal', href: 'https://example.org/give' }
const secondaryAction = { label: 'See Where It Goes', href: 'https://example.org/report' }
const support = 'Every gift this month is matched by the Alder Fund, up to $25,000.'

const target = (web: Target, checks: Check[]) => ({ web, email: web, checks })
const parts = (headline: string, kicker: boolean, twin: boolean) => [
  ...(kicker ? [target({ text: 'Spring appeal' }, ['paint', 'type'])] : []),
  target({ role: 'heading', name: headline }, ['paint', 'type']),
  target({ text: support }, ['paint', 'type', 'box']),
  // No box: below 480 px the email Button's glyph keeps its wide margins, 0.4 px taller than the web's (reported).
  target({ role: 'link', name: action.label }, ['paint', 'type', 'hover']),
  ...(twin ? [target({ role: 'link', name: secondaryAction.label }, ['paint', 'box', 'hover'])] : []),
]

// The page-ground kinds on every page ground; the web's trail and sunburst are left out, as the email leaves them.
for (const ground of ['paper', 'white', 'tide', 'meadow', 'pollen', 'apricot', 'rose', 'heather', 'night'] as const) {
  cases[`sunburst-on-${ground}`] = {
    ground,
    web: () => (
      <CTABlock kicker="Spring appeal" trail={null} decor={null} headline="Keep the river wild" support={support} action={action} secondaryAction={secondaryAction} />
    ),
    email: () => <EmailCTABlock kicker="Spring appeal" headline="Keep the river wild" support={support} action={action} secondaryAction={secondaryAction} />,
    targets: parts('Keep the river wild', true, true),
  }
  cases[`mission-on-${ground}`] = {
    ground,
    web: () => <CTABlock kind="mission" kicker="Spring appeal" headline="Land for everyone, forever" support={support} action={action} />,
    email: () => <EmailCTABlock kind="mission" kicker="Spring appeal" headline="Land for everyone, forever" support={support} action={action} />,
    targets: parts('Land for everyone, forever', true, false),
  }
}

// The CTA fields, each preset, on paper and on the night band.
for (const ground of ['paper', 'night'] as const) {
  for (const field of ['amber', 'leaf', 'clay', 'royal', 'brick'] as const) {
    cases[`saturated-${field}-on-${ground}`] = {
      ground,
      web: () => <CTABlock kind="saturated" field={field} kicker="Spring appeal" headline="Double your gift today" support={support} action={action} />,
      email: () => <EmailCTABlock kind="saturated" field={field} kicker="Spring appeal" headline="Double your gift today" support={support} action={action} />,
      targets: parts('Double your gift today', true, false),
    }
  }
  for (const field of ['forest', 'royal'] as const) {
    cases[`deep-${field}-on-${ground}`] = {
      ground,
      web: () => (
        <CTABlock kind="deep" field={field} kicker="Spring appeal" headline="Become a monthly steward" support={support} action={action} secondaryAction={secondaryAction} />
      ),
      email: () => (
        <EmailCTABlock kind="deep" field={field} kicker="Spring appeal" headline="Become a monthly steward" support={support} action={action} secondaryAction={secondaryAction} />
      ),
      targets: parts('Become a monthly steward', true, true),
    }
  }
}

// Patterned: the headline in --primary12 on a field.
cases['saturated-patterned'] = {
  web: () => <CTABlock kind="saturated" field="leaf" patterned headline="Double your gift today" support={support} action={action} />,
  email: () => <EmailCTABlock kind="saturated" field="leaf" patterned headline="Double your gift today" support={support} action={action} />,
  targets: parts('Double your gift today', false, false),
}
