'use client'

import * as React from 'react'
import { SortableList } from '@fairgarden/design/data/sortable-list'
import styles from './agenda.module.css'

interface Item {
  id: string
  title: string
  minutes: number
}

/** A board meeting's agenda, put in order. */
export function SortableListAgenda() {
  const [items, setItems] = React.useState<Item[]>([
    { id: 'minutes', title: 'Approve last minutes', minutes: 5 },
    { id: 'treasurer', title: 'Treasurer’s report', minutes: 15 },
    { id: 'amendment', title: 'Amendment to Article IV', minutes: 30 },
    { id: 'other', title: 'Other business', minutes: 10 },
  ])
  return (
    <SortableList
      className={styles.list}
      label="Agenda"
      items={items}
      getKey={(item) => item.id}
      getLabel={(item) => item.title}
      renderItem={(item) => (
        <>
          {item.title} · {item.minutes} min
        </>
      )}
      onReorder={setItems}
      moveUpLabel={(name) => `Move ${name} up`}
      moveDownLabel={(name) => `Move ${name} down`}
      movedText={(name, position, count) => `${name}, ${position} of ${count}`}
    />
  )
}
