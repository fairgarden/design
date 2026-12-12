import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Image } from '@fairgarden/design/email/image'
import { Section } from '@fairgarden/design/email/section'
import { Ground } from '@fairgarden/design/email/ground'
import { Button } from '@fairgarden/design/email/button'
import { Text } from '@fairgarden/design/email/text'
import {
  Card,
  CardBody,
  CardFooter,
  CardKicker,
  CardMedia,
  CardMeta,
  CardTitle,
  CardTitleLink,
} from '@fairgarden/design/email/card'

const photo = (id: string, width: number, height: number) =>
  `https://images.unsplash.com/photo-${id}?w=${width * 2}&h=${height * 2}&fit=crop`

export function CardKinds() {
  return (
    <Email preview="Card kinds in email" lang="en">
      <Section gap={5}>
        <Text type="h2">Editorial, bare and faced</Text>
        <Card>
          <CardTitle>
            <CardTitleLink href="https://example.org/news/bird-count">Spring bird count</CardTitleLink>
          </CardTitle>
          <CardMeta>May 10 · River trail</CardMeta>
          <CardBody>Volunteers tallied 84 species along the river trail this year.</CardBody>
        </Card>
        <Card faced>
          <CardTitle>
            <CardTitleLink href="https://example.org/news/meadow">Meadow restoration, year three</CardTitleLink>
          </CardTitle>
          <CardMeta>Report · 6 min read</CardMeta>
          <CardBody>Three seasons of native seed, burning and patience.</CardBody>
        </Card>
        <Text type="h2">Block: the featured appeal</Text>
        <Card kind="block">
          <CardMedia>
            <Image src={photo('1488459716781-31db52582fe9', 525, 295)} alt="" width={525} height={295} />
          </CardMedia>
          <CardTitle>
            <CardTitleLink href="https://example.org/give/pantry">Stock the winter pantry</CardTitleLink>
          </CardTitle>
          <CardBody>$40 keeps a family in fresh produce for a month.</CardBody>
          <CardFooter>
            <Button href="https://example.org/give/pantry" size="sm">
              Give to the Pantry
            </Button>
          </CardFooter>
        </Card>
        <Text type="h2">Entry and unavailable</Text>
        <Card kind="entry">
          <CardMedia>
            <Image src={photo('1416879595882-3373a0480b5b', 120, 120)} alt="" width={120} height={120} />
          </CardMedia>
          <CardKicker>Grow</CardKicker>
          <CardTitle as="p">
            <CardTitleLink href="https://example.org/plots">Find a garden plot</CardTitleLink>
          </CardTitle>
        </Card>
        <Card faced disabled>
          <CardTitle>
            <CardTitleLink href="https://example.org/events/seed-swap">Seed swap</CardTitleLink>
          </CardTitle>
          <CardMeta>Full · April 26 · Library hall</CardMeta>
          <CardBody>Every table is taken. Join the waitlist on the event page.</CardBody>
        </Card>
      </Section>
      <Ground preset="night">
        <Section>
          <Card faced>
            <CardKicker>Night band</CardKicker>
            <CardTitle>
              <CardTitleLink href="https://example.org/annual-report">Our year in the garden</CardTitleLink>
            </CardTitle>
            <CardBody>On the night band and inside a field, the face is a paper light island with a dark edge.</CardBody>
          </Card>
        </Section>
      </Ground>
    </Email>
  )
}
