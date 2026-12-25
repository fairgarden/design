import {
  IndexRow,
  IndexRows,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/content/index-rows'

const events = [
  { date: 'Oct 3', title: 'Night walk at Hemlock Ravine' },
  { date: 'Oct 11', title: 'Seed swap' },
  { date: 'Oct 18', title: 'Orchard pruning' },
]

export function IndexRowsBasic() {
  return (
    <IndexRows kind="event">
      <IndexRowsList>
        {events.map((event) => (
          <IndexRow key={event.title} date={event.date}>
            <IndexRowTitle>
              <IndexRowTitleLink href="#events">
                {event.title}
              </IndexRowTitleLink>
            </IndexRowTitle>
          </IndexRow>
        ))}
      </IndexRowsList>
    </IndexRows>
  )
}
