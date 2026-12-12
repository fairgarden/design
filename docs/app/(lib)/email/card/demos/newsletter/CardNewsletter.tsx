import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Image } from '@fairgarden/design/email/image'
import { Section } from '@fairgarden/design/email/section'
import { Columns } from '@fairgarden/design/email/columns'
import { Link } from '@fairgarden/design/email/link'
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

export function CardNewsletter() {
  return (
    <Email preview="Riverside Community Garden: news for May" lang="en">
      <Section gap={5}>
        <Text type="h2">News from the garden</Text>
        <Card faced>
          <CardMedia>
            <Image src={photo('1464226184884-fa280b87c399', 550, 367)} alt="" width={550} height={367} />
          </CardMedia>
          <CardKicker>Harvest</CardKicker>
          <CardTitle>
            <CardTitleLink href="https://example.org/news/first-harvest">1,200 pounds of produce for the food pantry</CardTitleLink>
          </CardTitle>
          <CardMeta>May 17 · Riverside Garden</CardMeta>
          <CardBody>Our volunteers grew it, picked it and drove it across town: the most fresh food we have ever given away in a spring.</CardBody>
          <CardFooter>
            <Link kind="standalone" href="https://example.org/news/first-harvest">
              Read the Story
            </Link>
          </CardFooter>
        </Card>
        <Columns>
          <Card>
            <CardMedia>
              <Image src={photo('1488459716781-31db52582fe9', 264, 176)} alt="" width={264} height={176} />
            </CardMedia>
            <CardTitle>
              <CardTitleLink href="https://example.org/market">Saturday harvest market</CardTitleLink>
            </CardTitle>
            <CardMeta>Saturdays · 9 am to noon</CardMeta>
            <CardBody>Pay what you can for vegetables grown on our plots.</CardBody>
          </Card>
          <Card>
            <CardMedia>
              <Image src={photo('1559027615-cd4628902d4a', 264, 176)} alt="" width={264} height={176} />
            </CardMedia>
            <CardTitle>
              <CardTitleLink href="https://example.org/volunteer">New volunteer orientation</CardTitleLink>
            </CardTitle>
            <CardMeta>June 3 · Tool shed</CardMeta>
            <CardBody>An hour on safety, tools and where everything grows.</CardBody>
          </Card>
        </Columns>
      </Section>
    </Email>
  )
}
