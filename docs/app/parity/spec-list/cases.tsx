import * as React from 'react'
import { SpecList, SpecListItem } from '@fairgarden/design/data/spec-list'
import { SpecList as EmailSpecList, SpecListItem as EmailSpecListItem } from '@fairgarden/design/email/spec-list'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {}

const text = (value: string, checks: Check[]): { web: Target; email: Target; checks: Check[] } => ({
  web: { text: value },
  email: { text: value },
  checks,
})
const list = { web: { testId: 'list' }, email: { testId: 'list' }, checks: ['box'] as Check[] }

const receipt: [string, string][] = [
  ['Amount', '$250.00'],
  ['Date', 'December 9, 2026'],
  ['Payment method', 'Visa ending in 4242'],
  ['Receipt number', 'FG-2026-004213'],
]

function both(items: [string, string][]) {
  return {
    web: () => (
      <div data-testid="list">
        <SpecList>
          {items.map(([label, value]) => (
            <SpecListItem key={label} label={label}>
              {value}
            </SpecListItem>
          ))}
        </SpecList>
      </div>
    ),
    email: () => (
      <div data-testid="list">
        <EmailSpecList>
          {items.map(([label, value]) => (
            <EmailSpecListItem key={label} label={label}>
              {value}
            </EmailSpecListItem>
          ))}
        </EmailSpecList>
      </div>
    ),
  }
}

// The receipt on every ground and field (in a field the list stacks below 480 px, as the web's under 320 px).
for (const { id, ground, field } of grounds) {
  cases[`receipt-on-${id}`] = {
    ground,
    field,
    ...both(receipt),
    targets: [
      text('Amount', ['paint', 'type']),
      text('$250.00', ['paint', 'type']),
      text('Payment method', ['paint', 'type']),
      text('FG-2026-004213', ['paint', 'type']),
      list,
    ],
  }
}

// One item on its own.
cases.single = {
  web: () => (
    <div data-testid="list">
      <SpecList>
        <SpecListItem label="Tax-deductible amount">$250.00</SpecListItem>
      </SpecList>
    </div>
  ),
  email: () => (
    <div data-testid="list">
      <EmailSpecListItem label="Tax-deductible amount">$250.00</EmailSpecListItem>
    </div>
  ),
  targets: [text('Tax-deductible amount', ['paint', 'type']), text('$250.00', ['paint', 'type']), list],
}
