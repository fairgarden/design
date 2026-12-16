import * as React from 'react'
import { TextDiff } from '@fairgarden/design/content/text-diff'
import { TextDiff as EmailTextDiff } from '@fairgarden/design/email/text-diff'
import type { ParityCases, Target } from '../parity'
import type { StyleChecks } from '../expectStyles'

export const cases: ParityCases = {}
export const styles: StyleChecks = {}

const before = `Members meet on the first Sunday of every month.

The board may call a special meeting with seven days' notice.

Dues are paid each spring.`

const after = `Members meet on the first Sunday of every month.

The board may call a special meeting with fourteen days' notice, by email.

Dues are paid each spring.

Members who cannot pay may ask the treasurer to waive them.`

const words = { deletedLabel: 'Deleted', insertedLabel: 'Inserted' }
const text = (value: string) => ({ web: { text: value } as Target, email: { text: value } as Target })

// The redline's marks, outside the email's key (the web reads its words for a change out instead).
const marks: StyleChecks[string] = [
  {
    web: 'del',
    email: ':not([data-diff-key]) > del',
    properties: ['color', 'font-size', 'text-decoration-line', 'text-decoration-color', 'text-decoration-thickness'],
  },
  {
    web: 'ins',
    email: ':not([data-diff-key]) > ins',
    properties: ['color', 'font-size', 'text-decoration-line', 'text-decoration-style', 'text-decoration-color', 'text-underline-offset'],
  },
]

for (const { id, ground, field } of [{ id: 'paper' }, { id: 'night', ground: 'night' as const }, { id: 'forest', field: 'forest' as const }]) {
  cases[`inline-${id}`] = {
    ground,
    field,
    web: () => <TextDiff before={before} after={after} {...words} />,
    email: () => <EmailTextDiff before={before} after={after} {...words} />,
    targets: [
      { ...text('Members meet on the first Sunday of every month.'), checks: ['paint', 'type', 'box', 'text'] },
      { ...text('Dues are paid each spring.'), checks: ['paint', 'type', 'box', 'text'] },
    ],
  }
  styles[`inline-${id}`] = marks

  cases[`split-${id}`] = {
    ground,
    field,
    web: () => <TextDiff kind="split" before={before} after={after} beforeLabel="In force" afterLabel="As amended" {...words} />,
    email: () => <EmailTextDiff kind="split" before={before} after={after} beforeLabel="In force" afterLabel="As amended" {...words} />,
    targets: [{ ...text('Members meet on the first Sunday of every month.'), checks: ['paint', 'type', 'box', 'text'] }],
  }
  // A version's name: the web's first is the head's, hidden below 768 px, so its cells' are reached by selector.
  styles[`split-${id}`] = [
    ...marks,
    {
      web: 'div:not([aria-hidden]) > span:first-child',
      email: 'div > div:first-child > p:only-child',
      properties: ['color', 'font-size', 'font-weight', 'letter-spacing', 'text-transform', 'line-height'],
    },
  ]
}

// Folds: the web's disclosure is a line of text in the email; the paragraph beside the change stays.
const unchanged = ['The garden is open from dawn to dusk.', 'Plots are assigned each March.', 'Tools are shared.', 'Officers serve two-year terms.']
cases.folded = {
  web: () => (
    <TextDiff
      before={[...unchanged, 'The quorum is ten members.'].join('\n\n')}
      after={[...unchanged, 'The quorum is twelve members.'].join('\n\n')}
      context={1}
      unchangedLabel="3 unchanged paragraphs"
      {...words}
    />
  ),
  email: () => (
    <EmailTextDiff
      before={[...unchanged, 'The quorum is ten members.'].join('\n\n')}
      after={[...unchanged, 'The quorum is twelve members.'].join('\n\n')}
      context={1}
      unchangedLabel="3 unchanged paragraphs"
      {...words}
    />
  ),
  targets: [{ ...text('Officers serve two-year terms.'), checks: ['paint', 'type', 'box', 'text'] }],
}
