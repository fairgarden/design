import * as React from 'react'
import { SpecGrid, SpecGridItem } from '@fairgarden/design/data/spec-grid'
import { SpecGrid as EmailSpecGrid, SpecGridItem as EmailSpecGridItem } from '@fairgarden/design/email/spec-grid'
import type { IconName } from '@fairgarden/design/icons/paths'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {}

const text = (value: string, checks: Check[]): { web: Target; email: Target; checks: Check[] } => ({
  web: { text: value },
  email: { text: value },
  checks,
})
const grid = { web: { testId: 'grid' }, email: { testId: 'grid' }, checks: ['box'] as Check[] }
const all: Check[] = ['paint', 'type', 'box', 'text']

interface Item {
  label: string
  value: React.ReactNode
  icon?: IconName
  estimated?: boolean
}

/** The same grid on both sides; `width` sets both in a narrower container, the email's with `columns={1}`. */
function both(items: Item[], options: { width?: number } = {}) {
  const { width } = options
  const box = width ? { width } : undefined
  return {
    web: () => (
      <div data-testid="grid" style={box}>
        <SpecGrid label="Event details">
          {items.map((item) => (
            <SpecGridItem key={item.label} label={item.label} icon={item.icon} estimated={item.estimated}>
              {item.value}
            </SpecGridItem>
          ))}
        </SpecGrid>
      </div>
    ),
    email: () => (
      <div data-testid="grid" style={box}>
        <EmailSpecGrid label="Event details" columns={width ? 1 : undefined}>
          {items.map((item) => (
            <EmailSpecGridItem key={item.label} label={item.label} icon={item.icon} estimated={item.estimated}>
              {item.value}
            </EmailSpecGridItem>
          ))}
        </EmailSpecGrid>
      </div>
    ),
  }
}

// An event's when, where and cost: three cells, so the second row has one.
const event: Item[] = [
  { label: 'When', value: 'Saturday, January 17, 2027, 9 a.m. to noon' },
  { label: 'Where', value: 'Mill Road Barn, 412 Mill Road, Linden' },
  { label: 'Cost', value: 'Free; bring work gloves' },
]

for (const { id, ground, field } of grounds) {
  cases[`event-on-${id}`] = {
    ground,
    field,
    ...both(event),
    targets: [
      text('When', all),
      text('Saturday, January 17, 2027, 9 a.m. to noon', all),
      text('Cost', all),
      text('Free; bring work gloves', all),
      grid,
    ],
  }
}

// A membership's details: four cells, two rows of two; figures in tabular numerals.
cases.membership = {
  ...both([
    { label: 'Level', value: 'Steward' },
    { label: 'Member since', value: '2019' },
    { label: 'Expires', value: 'December 31, 2026' },
    { label: 'Member number', value: 'RFB-004213' },
  ]),
  targets: [text('Member since', all), text('2019', all), text('Member number', all), text('RFB-004213', all), grid],
}

// Icons before the labels; the value sits flush under the icon.
cases.icons = {
  ...both([
    { label: 'Contact', value: 'volunteer@riverside.org', icon: 'mail' },
    { label: 'Packet', value: 'Waiver and map (PDF)', icon: 'description' },
  ]),
  targets: [text('Contact', all), text('volunteer@riverside.org', all), text('Packet', all), grid],
}

// An estimate: a dotted rule and "≈" before the value.
cases.estimated = {
  ...both([
    { label: 'Volunteers', value: '120 people', estimated: true },
    { label: 'Trees planted', value: '400' },
  ]),
  targets: [text('Volunteers', all), text('≈ 120 people', all), text('400', all), grid],
}

// A value of several lines.
cases.address = {
  ...both([
    {
      label: 'Where',
      value: (
        <>
          Mill Road Barn
          <br />
          412 Mill Road, Linden, NJ 07036
        </>
      ),
    },
    { label: 'Parking', value: 'Free in the north lot; overflow at Linden School across the road' },
  ]),
  targets: [text('Where', all), text('Free in the north lot; overflow at Linden School across the road', all), text('Parking', all), grid],
}

// A grid in a container under 360 px: one column, as `columns={1}`.
cases['one-column'] = {
  ...both(event, { width: 300 }),
  targets: [text('When', all), text('Where', all), text('Mill Road Barn, 412 Mill Road, Linden', all), grid],
}

// One item on its own.
cases.single = {
  web: () => (
    <div data-testid="grid">
      <SpecGrid>
        <SpecGridItem label="Suggested gift">$50</SpecGridItem>
      </SpecGrid>
    </div>
  ),
  email: () => (
    <div data-testid="grid">
      <EmailSpecGridItem label="Suggested gift">$50</EmailSpecGridItem>
    </div>
  ),
  targets: [text('Suggested gift', all), text('$50', all), grid],
}
