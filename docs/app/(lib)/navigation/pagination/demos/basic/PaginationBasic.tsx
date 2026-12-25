'use client'

import { Pagination } from '@fairgarden/design/navigation/pagination'

export function PaginationBasic() {
  return (
    <Pagination
      aria-label="Pages of sightings"
      page={1}
      count={8}
      getHref={(page) => `#page-${page}`}
      pageLabel={(page) => `Page ${page}`}
      statusText={(page, count) => `Page ${page} of ${count}`}
      previousLabel="Previous"
      nextLabel="Next"
    />
  )
}
