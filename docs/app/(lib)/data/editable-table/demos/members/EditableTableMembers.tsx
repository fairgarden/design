'use client'

import * as React from 'react'
import { EditableTable, type EditableTableColumn } from '@fairgarden/design/data/editable-table'

interface Member {
  id: string
  name: string
  plot: string
  dues: number | null
  volunteer: boolean
}

const statuses = [
  { value: 'A', label: 'Bed A' },
  { value: 'B', label: 'Bed B' },
  { value: 'C', label: 'Bed C' },
]

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const columns: EditableTableColumn<Member>[] = [
  { key: 'name', header: 'Name', editor: 'text', required: true },
  { key: 'plot', header: 'Plot', editor: { type: 'select', options: statuses } },
  {
    key: 'dues',
    header: 'Dues',
    editor: 'number',
    numeric: true,
    format: (member) => (member.dues == null ? '—' : money.format(member.dues)),
  },
  { key: 'volunteer', header: 'Volunteer', editor: 'checkbox' },
]

const members: Member[] = [
  { id: '1', name: 'Maya Ortiz', plot: 'A', dues: 20, volunteer: true },
  { id: '2', name: 'Sam Lee', plot: 'B', dues: 25, volunteer: false },
  { id: '3', name: 'Ana Díaz', plot: 'A', dues: null, volunteer: true },
  { id: '4', name: 'Kofi Mensah', plot: 'C', dues: 20, volunteer: false },
]

/** A member list: edit a cell in place on a wide screen, a member's row in a sheet on a phone, and filter by any column. */
export function EditableTableMembers() {
  const [rows, setRows] = React.useState(members)
  return (
    <EditableTable
      caption="Members, spring season"
      rows={rows}
      getRowKey={(member) => member.id}
      rowHeader="name"
      columns={columns}
      onRowChange={(next) => setRows((was) => was.map((member) => (member.id === next.id ? next : member)))}
      filterLabel="Find a member"
      emptyText={(query) => `No members match “${query}”.`}
      editCellLabel={(column, member) => `Edit ${column.toLowerCase()}, ${member}`}
      editLabel={(member) => `Edit ${member}`}
      saveLabel="Save"
      cancelLabel="Cancel"
      closeLabel="Close"
    />
  )
}
