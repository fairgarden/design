import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@fairgarden/design/data/table'

const counts = [
  ['April', 716],
  ['May', 902],
  ['June', 874],
]

export function TableBasic() {
  return (
    <Table>
      <TableCaption>Birds counted per month</TableCaption>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Month</TableHeaderCell>
          <TableHeaderCell numeric>Birds</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {counts.map(([month, birds]) => (
          <TableRow key={month}>
            <TableHeaderCell>{month}</TableHeaderCell>
            <TableCell numeric>{birds}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
