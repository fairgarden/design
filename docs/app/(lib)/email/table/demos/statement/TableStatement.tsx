import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFoot,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@fairgarden/design/email/table'
import { Text } from '@fairgarden/design/email/text'

interface Gift {
  date: string
  fund: string
  amount: number
}

const gifts: readonly Gift[] = [
  { date: 'Jan 15', fund: 'Winter food drive', amount: 250 },
  { date: 'Apr 2', fund: 'Community garden', amount: 100 },
  { date: 'Jun 30', fund: 'Where needed most', amount: 500 },
  { date: 'Nov 28', fund: 'Giving Tuesday match', amount: 300 },
]

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** A row of your own: Table reads the parts it returns. */
function GiftRow({ gift }: { gift: Gift }) {
  return (
    <TableRow>
      <TableHeaderCell>{gift.date}</TableHeaderCell>
      <TableCell>{gift.fund}</TableCell>
      <TableCell numeric>{usd.format(gift.amount)}</TableCell>
    </TableRow>
  )
}

export function TableStatement() {
  const total = gifts.reduce((sum, gift) => sum + gift.amount, 0)
  return (
    <Email preview="Your 2026 giving statement" lang="en">
      <Section gap={5}>
        <Text type="h2">Your 2026 Giving Statement</Text>
        <Text>Thank you for giving four times this year. Here is every gift, for your tax records.</Text>
        <Table strategy="fit" notes="No goods or services were provided in exchange for these gifts.">
          <TableCaption label="Statement 2026" note="Amounts in US dollars.">
            Gifts from Maya Ortiz
          </TableCaption>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Date</TableHeaderCell>
              <TableHeaderCell>Fund</TableHeaderCell>
              <TableHeaderCell numeric>Amount</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {gifts.map((gift) => (
              <GiftRow key={gift.date} gift={gift} />
            ))}
          </TableBody>
          <TableFoot>
            <TableRow>
              <TableHeaderCell colSpan={2}>Total</TableHeaderCell>
              <TableCell numeric>{usd.format(total)}</TableCell>
            </TableRow>
          </TableFoot>
        </Table>
      </Section>
    </Email>
  )
}
