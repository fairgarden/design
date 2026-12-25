'use client'

import { Search } from '@fairgarden/design/forms/search'

export function SearchBasic() {
  return (
    <Search
      label="Search the guide"
      placeholder="Search the guide…"
      clearLabel="Clear search"
      submitLabel="Search"
      emptyText={(query) => `No results for “${query}”`}
    />
  )
}
