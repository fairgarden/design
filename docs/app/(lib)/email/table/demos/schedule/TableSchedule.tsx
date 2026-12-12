import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@fairgarden/design/email/table'
import { Text } from '@fairgarden/design/email/text'

const shifts = [
  { day: 'Saturday, Dec 13', task: 'Sorting', time: '9:00–12:00', place: 'Warehouse' },
  { day: 'Saturday, Dec 13', task: 'Delivery', time: '13:00–16:00', place: 'North route' },
  { day: 'Tuesday, Dec 16', task: 'Pantry', time: '17:00–19:30', place: 'Elm Street' },
]

export function TableSchedule() {
  return (
    <Email preview="Your volunteer shifts this week" lang="en">
      <Section gap={5}>
        <Text type="h2">Your Shifts This Week</Text>
        <Table notes="Closed-toe shoes, please. Gloves are provided.">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Day</TableHeaderCell>
              <TableHeaderCell>Task</TableHeaderCell>
              <TableHeaderCell numeric>Time</TableHeaderCell>
              <TableHeaderCell>Place</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {shifts.map((shift) => (
              <TableRow key={`${shift.day} ${shift.task}`}>
                <TableHeaderCell>{shift.day}</TableHeaderCell>
                <TableCell>{shift.task}</TableCell>
                <TableCell numeric>{shift.time}</TableCell>
                <TableCell>{shift.place}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </Email>
  )
}
