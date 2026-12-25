'use client'

import {
  EditableTable,
  type EditableTableColumn,
} from '@fairgarden/design/data/editable-table'
import { useState } from 'react'

type Member = {
  name: string
  plot: string
}

const columns: EditableTableColumn<Member>[] = [
  { key: 'name', header: 'Name' },
  { key: 'plot', header: 'Plot', editor: 'text' },
]

export function EditableTableBasic() {
  const [rows, setRows] = useState<Member[]>([
    { name: 'Maya Ortiz', plot: 'Bed A' },
    { name: 'Sam Lee', plot: 'Bed B' },
  ])

  return (
    <EditableTable
      caption="Members, spring season"
      rows={rows}
      getRowKey={(member) => member.name}
      rowHeader="name"
      columns={columns}
      onRowChange={(next, previous) =>
        setRows(rows.map((row) => (row === previous ? next : row)))
      }
      editCellLabel={(column, row) => `Edit ${column}, ${row}`}
      editLabel={(row) => `Edit ${row}`}
      saveLabel="Save"
      cancelLabel="Cancel"
      closeLabel="Close"
    />
  )
}
