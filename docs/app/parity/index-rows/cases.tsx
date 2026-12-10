import * as React from 'react'
import { Link } from '@fairgarden/design/actions/link'
import * as Web from '@fairgarden/design/content/index-rows'
import * as Email from '@fairgarden/design/email/index-rows'
import { Image } from '@fairgarden/design/email/image'
import { Link as EmailLink } from '@fairgarden/design/email/link'
import { Text } from '@fairgarden/design/email/text'
import typeStyles from '@fairgarden/design/utils/type.module.css'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {}

const text = (value: string, checks: Check[]): { web: Target; email: Target; checks: Check[] } => ({
  web: { text: value },
  email: { text: value },
  checks,
})
const link = (name: string, checks: Check[]): { web: Target; email: Target; checks: Check[] } => ({
  web: { role: 'link', name },
  email: { role: 'link', name },
  checks,
})
const rows = { web: { testId: 'rows' }, email: { testId: 'rows' }, checks: ['box'] as Check[] }
const all: Check[] = ['paint', 'type', 'box', 'text']

/** A flat placeholder thumbnail, so no case waits on the network. */
const thumb =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72"><rect width="72" height="72" fill="#b8c4a8"/><path d="M0 56 24 32l16 14 12-10 20 20v16H0z" fill="#5f6f4e"/></svg>'
  )

interface Row {
  title: string
  rank?: number
  date?: [string, string]
  thumb?: boolean
  count?: string
  meta?: string
  dek?: string
}

interface Options {
  kind: Web.IndexRowsKind
  rows: Row[]
  heading?: string
  footer?: string
}

/** The same listing on both sides, from one description. */
function both({ kind, rows: list, heading, footer }: Options) {
  return {
    web: () => (
      <div data-testid="rows">
        <Web.IndexRows kind={kind}>
          {heading ? (
            <Web.IndexRowsHeader>
              <h2 className={typeStyles.typeItemhead}>{heading}</h2>
            </Web.IndexRowsHeader>
          ) : null}
          <Web.IndexRowsList>
            {list.map((row) => (
              <Web.IndexRow
                key={row.title}
                rank={row.rank}
                date={row.date ? <time dateTime={row.date[0]}>{row.date[1]}</time> : undefined}
                // eslint-disable-next-line @next/next/no-img-element -- the email's twin is a plain img
                thumb={row.thumb ? <img src={thumb} alt="" width={72} height={72} /> : undefined}
              >
                <Web.IndexRowTitle>
                  <Web.IndexRowTitleLink href="https://example.org/events">{row.title}</Web.IndexRowTitleLink>
                  {row.count ? <Web.IndexRowCount>{row.count}</Web.IndexRowCount> : null}
                </Web.IndexRowTitle>
                {row.meta ? <Web.IndexRowMeta>{row.meta}</Web.IndexRowMeta> : null}
                {row.dek ? <Web.IndexRowDek>{row.dek}</Web.IndexRowDek> : null}
              </Web.IndexRow>
            ))}
          </Web.IndexRowsList>
          {footer ? (
            <Web.IndexRowsFooter>
              <Link kind="standalone" href="https://example.org/all">
                {footer}
              </Link>
            </Web.IndexRowsFooter>
          ) : null}
        </Web.IndexRows>
      </div>
    ),
    email: () => (
      <div data-testid="rows">
        <Email.IndexRows kind={kind}>
          {heading ? (
            <Email.IndexRowsHeader>
              <Text type="itemhead" as="h2">
                {heading}
              </Text>
            </Email.IndexRowsHeader>
          ) : null}
          <Email.IndexRowsList>
            {list.map((row) => (
              <Email.IndexRow
                key={row.title}
                rank={row.rank}
                date={row.date ? <time dateTime={row.date[0]}>{row.date[1]}</time> : undefined}
                thumb={row.thumb ? <Image src={thumb} alt="" width={72} height={72} radius="frame" /> : undefined}
              >
                <Email.IndexRowTitle>
                  <Email.IndexRowTitleLink href="https://example.org/events">{row.title}</Email.IndexRowTitleLink>
                  {row.count ? <Email.IndexRowCount>{row.count}</Email.IndexRowCount> : null}
                </Email.IndexRowTitle>
                {row.meta ? <Email.IndexRowMeta>{row.meta}</Email.IndexRowMeta> : null}
                {row.dek ? <Email.IndexRowDek>{row.dek}</Email.IndexRowDek> : null}
              </Email.IndexRow>
            ))}
          </Email.IndexRowsList>
          {footer ? (
            <Email.IndexRowsFooter>
              <EmailLink kind="standalone" href="https://example.org/all">
                {footer}
              </EmailLink>
            </Email.IndexRowsFooter>
          ) : null}
        </Email.IndexRows>
      </div>
    ),
  }
}

// A newsletter's "Coming up": the date key above each linked title, the place below.
const events: Row[] = [
  { title: 'Winter tree planting at Mill Road', date: ['2027-01-17', 'Sat 17 Jan'], meta: 'Mill Road Barn · 9 a.m.' },
  { title: 'Seed swap and potluck', date: ['2027-01-24', 'Sun 24 Jan'], meta: 'Linden Library · 1 p.m.' },
  { title: 'Volunteer orientation', date: ['2027-02-03', 'Wed 03 Feb'], meta: 'Online · 6:30 p.m.' },
]

for (const { id, ground, field } of grounds) {
  cases[`event-on-${id}`] = {
    ground,
    field,
    ...both({ kind: 'event', rows: events, footer: 'See all events' }),
    targets: [
      text('Sat 17 Jan', all),
      link('Winter tree planting at Mill Road', ['paint', 'type', 'box', 'hover']),
      text('Mill Road Barn · 9 a.m.', all),
      text('Wed 03 Feb', all),
      link('See all events', ['paint', 'type']),
      rows,
    ],
  }
}

// Ranked: a muted rank numeral column, titles with counts.
const topics: Row[] = [
  { title: 'Winter food drive', rank: 1, count: '(29)' },
  { title: 'Trail work', rank: 2, count: '(21)' },
  { title: 'Native plants', rank: 3, count: '(17)' },
]

// Related: a thumbnail beside each title.
const related: Row[] = [
  { title: 'How the pantry stocks its shelves', thumb: true },
  { title: 'Ten years of the community garden', thumb: true },
]

// Article: serif titles, a caps meta line and an optional dek.
const stories: Row[] = [
  {
    title: 'The long return of the river otter',
    meta: 'Field notes · 12 Sep 2026',
    dek: 'Twenty years after the last sighting, volunteers found tracks on the sandbar below the mill.',
  },
  { title: 'Why we leave the dead trees standing', meta: 'Stewardship · 3 Sep 2026' },
]

for (const id of ['paper', 'night', 'forest'] as const) {
  const scope = id === 'forest' ? { field: id } : { ground: id }
  cases[`ranked-on-${id}`] = {
    ...scope,
    ...both({ kind: 'ranked', rows: topics, heading: 'Most read topics', footer: 'See all topics' }),
    targets: [
      text('Most read topics', ['paint', 'type', 'text']),
      text('1', all),
      link('Winter food drive', ['paint', 'type', 'box', 'hover']),
      text('(29)', all),
      text('3', all),
      rows,
    ],
  }
  cases[`related-on-${id}`] = {
    ...scope,
    ...both({ kind: 'related', rows: related }),
    targets: [link('How the pantry stocks its shelves', ['paint', 'type', 'box', 'hover']), link('Ten years of the community garden', ['paint', 'type']), rows],
  }
  cases[`article-on-${id}`] = {
    ...scope,
    ...both({ kind: 'article', rows: stories }),
    targets: [
      link('The long return of the river otter', ['paint', 'type', 'box', 'hover']),
      text('Field notes · 12 Sep 2026', all),
      text('Twenty years after the last sighting, volunteers found tracks on the sandbar below the mill.', all),
      text('Stewardship · 3 Sep 2026', all),
      rows,
    ],
  }
}

// An event without its date: the title opens the row.
cases['event-undated'] = {
  ...both({ kind: 'event', rows: [{ title: 'Spring cleanup (date to come)', meta: 'Riverside Park' }] }),
  targets: [link('Spring cleanup (date to come)', ['paint', 'type', 'box']), text('Riverside Park', all), rows],
}
