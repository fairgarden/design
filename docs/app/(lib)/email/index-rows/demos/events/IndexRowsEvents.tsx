import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import {
  IndexRow,
  IndexRowMeta,
  IndexRows,
  IndexRowsFooter,
  IndexRowsHeader,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/email/index-rows'
import { Link } from '@fairgarden/design/email/link'
import { Section } from '@fairgarden/design/email/section'
import { SectionHeader } from '@fairgarden/design/email/section-header'

const events = [
  { date: '2027-01-16', key: 'Sat, Jan 16', title: 'Winter tree planting at Mill Road', meta: 'Mill Road Barn · 9 a.m.', href: 'https://riverside.example.org/events/tree-planting' },
  { date: '2027-01-24', key: 'Sun, Jan 24', title: 'Seed swap and potluck', meta: 'Linden Library · 1 p.m.', href: 'https://riverside.example.org/events/seed-swap' },
  { date: '2027-02-03', key: 'Wed, Feb 3', title: 'Volunteer orientation', meta: 'Online · 6:30 p.m.', href: 'https://riverside.example.org/events/orientation' },
]

export function IndexRowsEvents() {
  return (
    <Email preview="Coming up at Riverside Food Bank" lang="en">
      <Section>
        <IndexRows kind="event">
          <IndexRowsHeader>
            <SectionHeader eyebrow="Coming up" heading="Join Us This Winter" level="module" />
          </IndexRowsHeader>
          <IndexRowsList>
            {events.map((event) => (
              <IndexRow key={event.title} date={<time dateTime={event.date}>{event.key}</time>}>
                <IndexRowTitle>
                  <IndexRowTitleLink href={event.href}>{event.title}</IndexRowTitleLink>
                </IndexRowTitle>
                <IndexRowMeta>{event.meta}</IndexRowMeta>
              </IndexRow>
            ))}
          </IndexRowsList>
          <IndexRowsFooter>
            <Link kind="standalone" href="https://riverside.example.org/events">
              See all events
            </Link>
          </IndexRowsFooter>
        </IndexRows>
      </Section>
    </Email>
  )
}
