import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@fairgarden/design/email/table'

export function TableBasic() {
  return (
    <Email preview="Your volunteer shifts" lang="en">
      <Section gap={4}>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Day</TableHeaderCell>
              <TableHeaderCell>Task</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableHeaderCell>Saturday</TableHeaderCell>
              <TableCell>Sorting</TableCell>
            </TableRow>
            <TableRow>
              <TableHeaderCell>Tuesday</TableHeaderCell>
              <TableCell>Pantry</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Section>
    </Email>
  )
}
