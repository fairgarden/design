'use client'

import { useState } from 'react'
import { Chip } from '@fairgarden/design/actions/chip'
import { FilterBar } from '@fairgarden/design/data/filter-bar'

export function FilterBarBasic() {
  const [filters, setFilters] = useState(['Volunteers', 'Bed A'])

  return (
    <FilterBar
      label="Filters"
      onClear={() => setFilters([])}
      clearLabel="Clear Filters"
      summary={filters.length ? '3 members' : '48 members'}
    >
      {filters.map((filter) => (
        <Chip
          key={filter}
          onRemove={() => setFilters(filters.filter((it) => it !== filter))}
          removeLabel={`Remove ${filter}`}
        >
          {filter}
        </Chip>
      ))}
    </FilterBar>
  )
}
