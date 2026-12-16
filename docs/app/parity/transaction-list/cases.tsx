import * as React from 'react'
import { Transaction, TransactionList } from '@fairgarden/design/data/ledger'
import { Transaction as EmailTransaction, TransactionList as EmailTransactionList } from '@fairgarden/design/email/transaction-list'
import type { Check, ParityCases, Target } from '../parity'
import type { StyleChecks } from '../expectStyles'

export const cases: ParityCases = {}
export const styles: StyleChecks = {}

const text = (value: string, checks: Check[]) => ({ web: { text: value } as Target, email: { text: value } as Target, checks })

// Each entry over a hairline.
const entryParts: StyleChecks[string] = [
  { web: 'li', email: '[role="listitem"]', properties: ['border-bottom-color', 'border-bottom-width'] },
  { web: 'li', email: '[role="listitem"] > tbody > tr > td', properties: ['padding-top', 'padding-bottom'] },
]

for (const { id, ground, field } of [{ id: 'paper' }, { id: 'night', ground: 'night' as const }, { id: 'forest', field: 'forest' as const }]) {
  cases[id] = {
    ground,
    field,
    web: () => (
      <TransactionList label="March" currency="USD">
        <Transaction date="2027-03-02" amount={-84} category="Supplies">
          Seed order
        </Transaction>
        <Transaction date="2027-03-05" amount={250}>
          Spring gift
        </Transaction>
      </TransactionList>
    ),
    email: () => (
      <EmailTransactionList label="March" currency="USD">
        <EmailTransaction date="2027-03-02" amount={-84} category="Supplies">
          Seed order
        </EmailTransaction>
        <EmailTransaction date="2027-03-05" amount={250}>
          Spring gift
        </EmailTransaction>
      </EmailTransactionList>
    ),
    targets: [
      text('Mar 2, 2027', ['paint', 'type']),
      text('Seed order', ['paint', 'type']),
      text('Supplies', ['paint', 'type']),
      text('-$84.00', ['paint', 'type']),
      text('+$250.00', ['paint', 'type']),
    ],
  }
  styles[id] = entryParts
}
