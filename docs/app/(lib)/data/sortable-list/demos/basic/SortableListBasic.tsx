'use client'

import { SortableList } from '@fairgarden/design/data/sortable-list'
import { useState } from 'react'

export function SortableListBasic() {
  const [items, setItems] = useState([
    'Approve last minutes',
    'Treasurer’s report',
    'Other business',
  ])

  return (
    <SortableList
      label="Agenda"
      items={items}
      getKey={(item) => item}
      getLabel={(item) => item}
      renderItem={(item) => item}
      onReorder={setItems}
      moveUpLabel={(item) => `Move ${item} up`}
      moveDownLabel={(item) => `Move ${item} down`}
      movedText={(item, position, count) => `${item}, ${position} of ${count}`}
    />
  )
}
