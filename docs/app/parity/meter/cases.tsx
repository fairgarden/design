import * as React from 'react'
import { Meter as EmailMeter } from '@fairgarden/design/email/meter'
import type { ParityCases, Target } from '../parity'
import type { StyleChecks } from '../expectStyles'
import { grounds } from '../grounds'
import { WebMeter } from './WebMeter'

export const cases: ParityCases = {}
export const styles: StyleChecks = {}

/** The meter's props; `of` is the goal its formatted value is shown out of. */
type Props = Omit<React.ComponentProps<typeof EmailMeter>, 'formatValue'> & { of?: string }

interface Options {
  /** The visible texts to compare (label, value, status word, stop labels). */
  texts: string[]
  ground?: (typeof grounds)[number]['ground']
  field?: (typeof grounds)[number]['field']
  /** Part selectors whose computed paint is compared. */
  parts?: StyleChecks[string]
}

function add(id: string, props: Props, options: Options) {
  const { texts, ground, field, parts = [] } = options
  const { of, ...emailProps } = props
  // The ring is inline on the web: a flex block makes both sides a block of the meter's own size.
  const wrapper: React.CSSProperties | undefined = props.kind === 'ring' ? { display: 'flex' } : undefined
  cases[id] = {
    ground,
    field,
    web: () => (
      <div data-testid="meter" style={wrapper}>
        <WebMeter {...props} />
      </div>
    ),
    email: () => (
      <div data-testid="meter" style={wrapper}>
        <EmailMeter {...emailProps} formatValue={of ? (formatted) => `${formatted} of ${of}` : undefined} />
      </div>
    ),
    targets: [
      ...texts.map((text) => ({ web: { text } as Target, email: { text } as Target, checks: ['paint' as const, 'type' as const, 'box' as const] })),
      { web: { testId: 'meter' }, email: { testId: 'meter' }, checks: ['box', 'text'] },
    ],
  }
  styles[id] = parts.map((part) => ({ ...part, web: `[data-testid="meter"] ${part.web}`, email: `[data-testid="meter"] ${part.email}` }))
}

const usd: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }

// The track's edge, the indicator, the threshold tick; on the email, the bordered table, its filled cell, the tick's border.
const barParts = (threshold: boolean): StyleChecks[string] => [
  { web: '[role="meter"] > div', email: 'table[style*="border-style:solid"]', properties: ['border-top-color', 'border-top-width'] },
  { web: '[role="meter"] > div > div', email: 'table[style*="border-style:solid"] td[style*="background-color"]', properties: ['background-color'] },
  ...(threshold
    ? [{ web: '[role="meter"] > div > span', email: 'td[style*="border-left-style:solid"]', properties: ['border-left-color'] }]
    : []),
]
const statusParts: StyleChecks[string] = [
  { web: '[role="meter"] svg', email: 'svg', properties: ['color', 'fill', 'stroke', 'width', 'height'] },
]

// The campaign: raised of the goal, in dollars.
add('campaign', { label: 'Raised', value: 32400, max: 50000, format: usd, of: '$50,000' }, {
  texts: ['Raised', '$32,400 of $50,000'],
  parts: barParts(false),
})
add('percent', { label: 'Spring appeal', value: 62 }, { texts: ['Spring appeal', '62%'], parts: barParts(false) })
add('empty', { label: 'Pledged', value: 0 }, { texts: ['Pledged', '0%'] })
add('full', { label: 'Pledged', value: 100 }, { texts: ['Pledged', '100%'], parts: barParts(false) })
add('no-label', { value: 40 }, { texts: ['40%'] })
add('threshold', { label: 'Match', value: 32400, max: 50000, threshold: 40000, format: usd, of: '$50,000' }, {
  texts: ['Match', '$32,400 of $50,000'],
  parts: barParts(true),
})
add('threshold-passed', { label: 'Match', value: 45000, max: 50000, threshold: 40000, format: usd }, {
  texts: ['Match', '$45,000'],
  parts: barParts(true),
})
add('status', { label: 'Seats', value: 46, max: 50, format: {}, threshold: 45, status: 'warning', statusText: 'Near limit' }, {
  texts: ['Seats', '46', 'Near limit'],
  parts: [...barParts(true), ...statusParts],
})
add('status-success', { label: 'Raised', value: 50000, max: 50000, format: usd, status: 'success', statusText: 'Goal met' }, {
  texts: ['Raised', '$50,000', 'Goal met'],
  parts: statusParts,
})
add('steps', { kind: 'steps', label: 'Shifts filled', value: 3, max: 5, format: {}, of: '5' }, {
  texts: ['Shifts filled', '3 of 5'],
  parts: [{ web: '[role="meter"] > div > span', email: 'td[style*="background-color"]', properties: ['background-color', 'border-top-color', 'width', 'height'] }],
})
add('ring', { kind: 'ring', label: 'Seedlings', value: 72 }, {
  texts: ['Seedlings', '72%'],
  parts: [
    { web: '[role="meter"] circle:first-child', email: 'circle:first-child', properties: ['stroke', 'stroke-width'] },
    { web: '[role="meter"] circle:last-child', email: 'circle:last-child', properties: ['stroke', 'stroke-dasharray'] },
  ],
})
add('ordinal', { kind: 'ordinal', label: 'Fire danger', value: 2, stops: ['Low', 'Moderate', 'High', 'Extreme'] }, {
  texts: ['Fire danger', 'Low', 'Moderate', 'High', 'Extreme'],
  parts: [{ web: '[role="meter"] svg', email: 'svg', properties: ['stroke'] }],
})

// The campaign bar, the ring and a status on every ground and field.
for (const { id, ground, field } of grounds) {
  add(`campaign-on-${id}`, { label: 'Raised', value: 32400, max: 50000, threshold: 40000, format: usd, of: '$50,000' }, {
    texts: ['Raised', '$32,400 of $50,000'],
    ground,
    field,
    parts: barParts(true),
  })
  add(`ring-on-${id}`, { kind: 'ring', label: 'Seedlings', value: 72 }, {
    texts: ['Seedlings', '72%'],
    ground,
    field,
    parts: [{ web: '[role="meter"] circle:first-child', email: 'circle:first-child', properties: ['stroke'] }],
  })
  add(`status-on-${id}`, { label: 'Seats', value: 48, max: 50, format: {}, status: 'danger', statusText: 'Over limit' }, {
    texts: ['Seats', 'Over limit'],
    ground,
    field,
    parts: statusParts,
  })
}
