import * as React from 'react'
import { Stat, StatBlock } from '@fairgarden/design/data/stat'
import { Stat as EmailStat, StatBlock as EmailStatBlock } from '@fairgarden/design/email/stat'
import { Text } from '@fairgarden/design/email/text'
import typeStyles from '@fairgarden/design/utils/type.module.css'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {}

const text = (value: string, checks: Check[]): { web: Target; email: Target; checks: Check[] } => ({
  web: { text: value },
  email: { text: value },
  checks,
})
// On the web the glyph's word is visually hidden text before the change; in email it names the glyph.
const delta = (word: string, value: string, checks: Check[]): { web: Target; email: Target; checks: Check[] } => ({
  web: { text: `${word} ${value}` },
  email: { text: value },
  checks,
})
const block = { web: { testId: 'block' }, email: { testId: 'block' }, checks: ['box'] as Check[] }
const all: Check[] = ['paint', 'type', 'box', 'text']

// Both take the same props; the email's glyph is named by a string, which the web takes too.
type StatData = React.ComponentProps<typeof EmailStat>

function both(stats: StatData[], kind?: 'row' | 'hero' | 'inline') {
  return {
    web: () => (
      <div data-testid="block">
        <StatBlock kind={kind}>
          {stats.map((stat, index) => (
            <Stat key={index} {...stat} />
          ))}
        </StatBlock>
      </div>
    ),
    email: () => (
      <div data-testid="block">
        <EmailStatBlock kind={kind}>
          {stats.map((stat, index) => (
            <EmailStat key={index} {...stat} />
          ))}
        </EmailStatBlock>
      </div>
    ),
  }
}

const meals: StatData = { label: 'Meals served', value: '1,240', qualifier: 'in December', source: 'Pantry log' }
const volunteers: StatData = { label: 'Volunteers', value: '86', unit: 'people', delta: '12% since 2025', deltaDirection: 'up', deltaLabel: 'Up' }
const waitlist: StatData = { label: 'Families waiting', value: '14', delta: '9 fewer than last year', deltaDirection: 'down', deltaLabel: 'Down' }
const raised: StatData = { label: 'Raised', value: '$48,500', qualifier: 'of a $60,000 goal' }

// Two stats: 2-up at 600 px, 1-up below 480 px.
cases['row-two'] = {
  ...both([meals, volunteers]),
  targets: [
    text('Meals served', all),
    text('1,240', all),
    text('people', ['paint', 'type', 'box']),
    text('in December', all),
    delta('Up', '12% since 2025', all),
    text('Pantry log', all),
    block,
  ],
}

// Four stats: compact figures, 2 × 2.
cases['row-four'] = {
  ...both([meals, volunteers, waitlist, { label: 'Pantries', value: '7' }]),
  targets: [
    text('Meals served', all),
    text('1,240', all),
    text('people', ['paint', 'type', 'box']),
    delta('Down', '9 fewer than last year', all),
    text('7', all),
    block,
  ],
}

// Three stats: 1-up in the email's column.
cases['row-three'] = {
  ...both([meals, waitlist, { label: 'Pantries', value: '7', source: 'As of December 1' }]),
  targets: [text('Families waiting', all), text('14', all), text('As of December 1', all), block],
}

// A figure past 5 characters: 1-up.
cases['row-long'] = {
  ...both([raised, meals]),
  targets: [text('Raised', all), text('$48,500', all), text('of a $60,000 goal', all), block],
}

cases.hero = {
  ...both([{ label: 'Meals served', value: '1,240', qualifier: 'by 86 volunteers this winter', delta: '12% since 2025', deltaLabel: 'Up' }], 'hero'),
  targets: [
    // On the web the mount is SVG behind the numeral, in the email its cell's own fill: the type, not the paint.
    text('1,240', ['type']),
    text('Meals served', ['paint', 'type']),
    text('by 86 volunteers this winter', ['paint', 'type']),
    delta('Up', '12% since 2025', ['paint', 'type']),
    block,
  ],
}

cases.inline = {
  web: () => (
    <p className={typeStyles.typeBody}>
      Your gift helped serve{' '}
      <StatBlock kind="inline">
        <Stat value="1,240" unit="meals" qualifier="this December" />
      </StatBlock>
      .
    </p>
  ),
  email: () => (
    // The web reset wraps a `p` pretty; the email Text doesn't yet.
    <Text style={{ textWrap: 'pretty' } as React.CSSProperties}>
      Your gift helped serve{' '}
      <EmailStatBlock kind="inline">
        <EmailStat value="1,240" unit="meals" qualifier="this December" />
      </EmailStatBlock>
      .
    </Text>
  ),
  targets: [text('1,240 meals', ['paint', 'type', 'box']), text('this December', ['paint', 'type', 'box'])],
}

// Every ground and field.
for (const { id, ground, field } of grounds) {
  cases[`row-on-${id}`] = {
    ground,
    field,
    ...both([meals, volunteers]),
    targets: [
      text('Meals served', ['paint', 'type', 'box']),
      text('1,240', ['paint', 'type']),
      delta('Up', '12% since 2025', ['paint', 'type']),
      block,
    ],
  }
}
