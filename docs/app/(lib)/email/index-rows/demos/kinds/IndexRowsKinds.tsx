import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Image } from '@fairgarden/design/email/image'
import {
  IndexRow,
  IndexRowCount,
  IndexRowDek,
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
import { Text } from '@fairgarden/design/email/text'

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?w=144&h=144&fit=crop`
const site = 'https://riverside.example.org'

const topics = [
  { label: 'Winter food drive', count: 29 },
  { label: 'Community garden', count: 21 },
  { label: 'Volunteer stories', count: 17 },
]

const related = [
  { title: 'How the pantry stocks its shelves', photo: '1488459716781-31db52582fe9' },
  { title: 'Ten years of the community garden', photo: '1416879595882-3373a0480b5b' },
]

export function IndexRowsKinds() {
  return (
    <Email preview="This month at Riverside Food Bank" lang="en">
      <Section gap={8}>
        <IndexRows kind="article">
          <IndexRowsHeader>
            <Text type="itemhead" as="h2">
              Recent Stories
            </Text>
          </IndexRowsHeader>
          <IndexRowsList>
            <IndexRow>
              <IndexRowTitle>
                <IndexRowTitleLink href={`${site}/stories/winter-drive`}>The winter drive fills the shelves early</IndexRowTitleLink>
              </IndexRowTitle>
              <IndexRowMeta>News · Dec 2, 2026</IndexRowMeta>
              <IndexRowDek>Neighbors gave 12,400 pounds of food in three weeks, a month ahead of last year.</IndexRowDek>
            </IndexRow>
            <IndexRow>
              <IndexRowTitle>
                <IndexRowTitleLink href={`${site}/stories/garden-beds`}>Why we rest the garden beds in winter</IndexRowTitleLink>
              </IndexRowTitle>
              <IndexRowMeta>Garden notes · Nov 24, 2026</IndexRowMeta>
            </IndexRow>
          </IndexRowsList>
        </IndexRows>

        <IndexRows kind="ranked">
          <IndexRowsHeader>
            <Text type="itemhead" as="h2">
              Most Read This Month
            </Text>
          </IndexRowsHeader>
          <IndexRowsList>
            {topics.map((topic, index) => (
              <IndexRow key={topic.label} rank={index + 1}>
                <IndexRowTitle>
                  <IndexRowTitleLink href={`${site}/topics`}>{topic.label}</IndexRowTitleLink>
                  <IndexRowCount>({topic.count})</IndexRowCount>
                </IndexRowTitle>
              </IndexRow>
            ))}
          </IndexRowsList>
          <IndexRowsFooter>
            <Link kind="standalone" href={`${site}/topics`}>
              See all topics
            </Link>
          </IndexRowsFooter>
        </IndexRows>

        <IndexRows kind="related">
          <IndexRowsHeader>
            <Text type="itemhead" as="h2">
              Related
            </Text>
          </IndexRowsHeader>
          <IndexRowsList>
            {related.map((story) => (
              <IndexRow key={story.title} thumb={<Image src={photo(story.photo)} alt="" width={72} height={72} radius="frame" />}>
                <IndexRowTitle>
                  <IndexRowTitleLink href={`${site}/stories`}>{story.title}</IndexRowTitleLink>
                </IndexRowTitle>
              </IndexRow>
            ))}
          </IndexRowsList>
        </IndexRows>
      </Section>
    </Email>
  )
}
