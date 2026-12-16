import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'
import { Link } from '@fairgarden/design/email/link'
import { Transaction, TransactionList } from '@fairgarden/design/email/transaction-list'

/** A donor's receipt for the year: each gift, then what to keep it for. */
export function TransactionListReceipt() {
  return (
    <Email preview="Your 2026 giving: $310" lang="en">
      <Section gap={5}>
        <Text type="h2">Thank you for your gifts in 2026</Text>
        <TransactionList label="Gifts in 2026" currency="USD">
          <Transaction date="2026-03-05" amount={250} category="Spring appeal" end={<Link href="https://example.org/receipts/1042">Receipt</Link>}>
            Gift
          </Transaction>
          <Transaction date="2026-11-28" amount={60} category="Tool fund" end={<Link href="https://example.org/receipts/1187">Receipt</Link>}>
            Gift
          </Transaction>
        </TransactionList>
        <Text tone="muted" type="caption">
          Riverside Community Garden is a 501(c)(3) nonprofit. No goods or services were given in return. Keep this email for your records.
        </Text>
      </Section>
    </Email>
  )
}
