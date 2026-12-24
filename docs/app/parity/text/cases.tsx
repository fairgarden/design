import * as React from 'react'
import { Text } from '@fairgarden/design/email/text'
import type { TypeRole } from '@fairgarden/design/email/text'
import typeStyles from '@fairgarden/design/utils/type.module.css'
import type { ParityCases } from '../parity'

// Every type role, in its own ink and muted, on paper and on the night band.
const roles: Record<TypeRole, string> = {
  displayXl: 'typeDisplayXl',
  display: 'typeDisplay',
  h2: 'typeH2',
  itemhead: 'typeItemhead',
  kicker: 'typeKicker',
  subhead: 'typeSubhead',
  lead: 'typeLead',
  quote: 'typeQuote',
  body: 'typeBody',
  bodyUi: 'typeBodyUi',
  secondaryName: 'typeSecondaryName',
  footnote: 'typeFootnote',
  buttonLg: 'typeButtonLg',
  button: 'typeButton',
  buttonSm: 'typeButtonSm',
  fieldLabel: 'typeFieldLabel',
  label: 'typeLabel',
  eyebrow: 'typeEyebrow',
  caption: 'typeCaption',
  small: 'typeSmall',
  data: 'typeData',
  readout: 'typeReadout',
  stat: 'typeStat',
  statCompact: 'typeStatCompact',
  marquee: 'typeMarquee',
}
const headingRoles: readonly string[] = ['displayXl', 'display', 'h2']
export const cases: ParityCases = {}
for (const ground of ['paper', 'night'] as const) {
  for (const [role, className] of Object.entries(roles) as [TypeRole, string][]) {
    for (const muted of [false, true]) {
      const text = `Spring planting ${role}${muted ? ' muted' : ''}`
      cases[`${role}${muted ? '-muted' : ''}-on-${ground}`] = {
        ground,
        web: () => (
          <p
            className={`${typeStyles[className as keyof typeof typeStyles]}${muted ? ` ${typeStyles.typeMuted}` : ''}`}
            style={{ margin: 0, color: headingRoles.includes(role) && !muted ? 'var(--role-heading)' : undefined }}
          >
            {text}
          </p>
        ),
        email: () => (
          <Text type={role} as="p" muted={muted}>
            {text}
          </Text>
        ),
        targets: [{ web: { text }, email: { text }, checks: ['type', 'paint'] }],
      }
    }
  }
}

