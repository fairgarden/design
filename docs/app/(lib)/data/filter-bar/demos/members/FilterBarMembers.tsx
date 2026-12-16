'use client'

import * as React from 'react'
import { Chip } from '@fairgarden/design/actions/chip'
import { Button } from '@fairgarden/design/actions/button'
import { FilterBar, SelectionBar } from '@fairgarden/design/data/filter-bar'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Select } from '@fairgarden/design/forms/select'
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@fairgarden/design/overlays/menu'
import styles from './members.module.css'

const members = [
  { id: '1', name: 'Maya Ortiz', plot: 'A', volunteer: true },
  { id: '2', name: 'Sam Lee', plot: 'B', volunteer: false },
  { id: '3', name: 'Ana Díaz', plot: 'A', volunteer: true },
  { id: '4', name: 'Kofi Mensah', plot: 'C', volunteer: false },
]
const views = [
  { value: 'all', label: 'All members' },
  { value: 'renewing', label: 'Renewing this month' },
]

/** Filters above a member list, and the selection bar while members are picked. */
export function FilterBarMembers() {
  const [filters, setFilters] = React.useState<string[]>(['Volunteers', 'Bed A'])
  const [picked, setPicked] = React.useState<string[]>([])
  const shown = members.filter(
    (member) => (!filters.includes('Volunteers') || member.volunteer) && (!filters.includes('Bed A') || member.plot === 'A')
  )
  return (
    <div className={styles.stack}>
      <FilterBar
        label="Filters"
        views={<Select variant="underline" items={views} defaultValue="all" aria-label="View" />}
        add={
          <Menu>
            <MenuTrigger variant="text" size="sm" icon="add">
              Add Filter
            </MenuTrigger>
            <MenuPopup>
              <MenuItem onClick={() => setFilters((was) => [...new Set([...was, 'Volunteers'])])}>Volunteers</MenuItem>
              <MenuItem onClick={() => setFilters((was) => [...new Set([...was, 'Bed A'])])}>Bed A</MenuItem>
            </MenuPopup>
          </Menu>
        }
        onClear={() => setFilters([])}
        clearLabel="Clear Filters"
        summary={`${shown.length} ${shown.length === 1 ? 'member' : 'members'}`}
      >
        {filters.map((filter) => (
          <Chip key={filter} onRemove={() => setFilters((was) => was.filter((name) => name !== filter))} removeLabel={`Remove ${filter}`}>
            {filter}
          </Chip>
        ))}
      </FilterBar>
      <ul className={styles.list}>
        {shown.map((member) => (
          <li key={member.id}>
            <Checkbox
              checked={picked.includes(member.id)}
              onCheckedChange={(checked) => setPicked((was) => (checked ? [...was, member.id] : was.filter((id) => id !== member.id)))}
            >
              {member.name}
            </Checkbox>
          </li>
        ))}
      </ul>
      <SelectionBar
        count={picked.length}
        countLabel={(count) => `${count} selected`}
        actions={<Button size="sm">Send Message</Button>}
        onClear={() => setPicked([])}
        clearLabel="Clear Selection"
      />
    </div>
  )
}
