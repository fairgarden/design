import * as React from 'react'
import { Button } from '@fairgarden/design/email/button'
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
import { Columns } from '@fairgarden/design/email/columns'
import { CTABlock } from '@fairgarden/design/email/cta-block'
import { Email } from '@fairgarden/design/email/email'
import { Footer, FooterBlock } from '@fairgarden/design/email/footer'
import { Hero } from '@fairgarden/design/email/hero'
import { Image } from '@fairgarden/design/email/image'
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
import { Quote, QuoteAttribution, QuoteName, QuotePortrait, QuoteRole, QuoteText } from '@fairgarden/design/email/quote'
import { Section } from '@fairgarden/design/email/section'
import { SectionHeader } from '@fairgarden/design/email/section-header'
import { Stat, StatBlock } from '@fairgarden/design/email/stat'
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFoot,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@fairgarden/design/email/table'
import { Text } from '@fairgarden/design/email/text'

const photo = (id: string, width: number, height: number) =>
  `https://images.unsplash.com/photo-${id}?w=${width * 2}&h=${height * 2}&fit=crop`

const stories = [
  { title: 'Saturday harvest market', meta: 'Saturdays · 9 am to noon', body: 'Pay what you can for vegetables grown on our plots.' },
  { title: 'New volunteer orientation', meta: 'June 3 · Tool shed', body: 'An hour on safety, tools and where everything grows.' },
]

const events = [
  { date: '2026-06-06', key: 'Jun 6', title: 'Trail crew: Mill Road', meta: '9 am · Mill Road trailhead' },
  { date: '2026-06-13', key: 'Jun 13', title: 'Pollinator walk', meta: '10 am · North meadow' },
  { date: '2026-06-20', key: 'Jun 20', title: 'River clean-up', meta: '8 am · Boat launch' },
  { date: '2026-06-27', key: 'Jun 27', title: 'Family planting day', meta: '9 am · Riverside garden' },
  { date: '2026-07-04', key: 'Jul 4', title: 'Picnic on the green', meta: 'Noon · Town green' },
]

/**
 * The email the size budget is measured on: a monthly newsletter as an
 * organization would send it, with every composed part once (the hero, a
 * lead story and two more, five events, three stats, a table of spending, a
 * testimonial, the appeal and the full footer).
 */
export function Newsletter({ name = 'Maya Ortiz', initials = 'MO' }: { name?: string; initials?: string }) {
  return (
    <Email preview="Riverbend Land Trust: news for June, and five ways to join in." lang="en">
      <Section>
        <Hero
          wayfinding="June newsletter"
          title="A spring of full beds and clear trails"
          lede="1,200 pounds of produce for the pantry, four miles of trail cleared, and a summer of ways to join in."
          actions={
            <Button href="https://example.org/news" variant="solid" size="lg">
              Read the News
            </Button>
          }
          photo={
            <Image
              src={photo('1464226184884-fa280b87c399', 552, 368)}
              alt="Crates of carrots, cucumbers and chilies at the pantry’s market day"
              width={552}
              height={368}
            />
          }
          caption="Market day at the Riverside garden."
        />
      </Section>
      <Section gap={5}>
        <SectionHeader eyebrow="From the garden" heading="News this month" seeAll={{ href: 'https://example.org/news', label: 'All news' }} />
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
          {stories.map((story) => (
            <Card key={story.title}>
              <CardMedia>
                <Image src={photo('1488459716781-31db52582fe9', 264, 176)} alt="" width={264} height={176} />
              </CardMedia>
              <CardTitle>
                <CardTitleLink href="https://example.org/news">{story.title}</CardTitleLink>
              </CardTitle>
              <CardMeta>{story.meta}</CardMeta>
              <CardBody>{story.body}</CardBody>
            </Card>
          ))}
        </Columns>
      </Section>
      <Section>
        <IndexRows kind="event">
          <IndexRowsHeader>
            <SectionHeader eyebrow="Coming up" heading="Join us this summer" level="module" />
          </IndexRowsHeader>
          <IndexRowsList>
            {events.map((event) => (
              <IndexRow key={event.title} date={<time dateTime={event.date}>{event.key}</time>}>
                <IndexRowTitle>
                  <IndexRowTitleLink href="https://example.org/events">{event.title}</IndexRowTitleLink>
                </IndexRowTitle>
                <IndexRowMeta>{event.meta}</IndexRowMeta>
              </IndexRow>
            ))}
          </IndexRowsList>
          <IndexRowsFooter>
            <Link kind="standalone" href="https://example.org/events">
              See all events
            </Link>
          </IndexRowsFooter>
        </IndexRows>
      </Section>
      <Section gap={5}>
        <SectionHeader eyebrow="This spring" heading="What your gifts did" />
        <StatBlock>
          <Stat label="Pounds of produce" value="1,200" qualifier="for the pantry" source="Harvest log, May 2026" />
          <Stat
            label="Trail cleared"
            value="4"
            unit="miles"
            delta="1 mile more than last spring"
            deltaLabel="Up"
          />
          <Stat label="Volunteers" value="212" unit="people" />
        </StatBlock>
        <Table strategy="fit" notes="Audited figures follow in the annual report.">
          <TableCaption label="Spring 2026" note="Amounts in US dollars.">
            Where your gifts went
          </TableCaption>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Program</TableHeaderCell>
              <TableHeaderCell numeric>Spent</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableHeaderCell>Trails</TableHeaderCell>
              <TableCell numeric>$4,200</TableCell>
            </TableRow>
            <TableRow>
              <TableHeaderCell>Food pantry</TableHeaderCell>
              <TableCell numeric>$3,100</TableCell>
            </TableRow>
            <TableRow>
              <TableHeaderCell>Classes</TableHeaderCell>
              <TableCell numeric>$1,800</TableCell>
            </TableRow>
          </TableBody>
          <TableFoot>
            <TableRow>
              <TableHeaderCell>Total</TableHeaderCell>
              <TableCell numeric>$9,100</TableCell>
            </TableRow>
          </TableFoot>
        </Table>
        <Quote kind="band">
          <QuoteText>“The garden kept my kids fed through the winter. Now I volunteer there on Saturdays.”</QuoteText>
          <QuoteAttribution>
            <QuotePortrait>{initials}</QuotePortrait>
            <QuoteName>{name}</QuoteName>
            <QuoteRole>Volunteer since 2024</QuoteRole>
          </QuoteAttribution>
        </Quote>
        <CTABlock
          kind="deep"
          kicker="Monthly stewards"
          headline="Care for the land all year"
          support="$15 a month keeps a mile of trail clear."
          action={{ label: 'Give Monthly', href: 'https://example.org/monthly' }}
          secondaryAction={{ label: 'Meet the Stewards', href: 'https://example.org/stewards' }}
        />
      </Section>
      <Footer
        brand={
          <Text type="itemhead" as="p">
            Riverbend Land Trust
          </Text>
        }
        organization="Riverbend Land Trust"
        blocks={
          <FooterBlock
            icon="mail"
            heading="Volunteer with us"
            action={
              <Button href="https://example.org/volunteer" variant="solid">
                Join a Trail Crew
              </Button>
            }
          >
            Crews meet on the first Saturday of each month.
          </FooterBlock>
        }
        address={['12 Mill Road', 'Riverbend, VT 05401']}
        contact={[
          { value: 'hello@riverbend.org', href: 'mailto:hello@riverbend.org' },
          { value: '(802) 555-0142', href: 'tel:+18025550142' },
        ]}
        social={[
          { label: 'Instagram', href: 'https://example.org/instagram' },
          { label: 'Bluesky', href: 'https://example.org/bluesky' },
        ]}
        sitemap={[
          {
            label: 'Our work',
            href: 'https://example.org/work',
            links: [
              { label: 'Trails', href: 'https://example.org/trails' },
              { label: 'Conservation', href: 'https://example.org/conservation' },
            ],
          },
          {
            label: 'Get involved',
            href: 'https://example.org/involved',
            links: [
              { label: 'Events', href: 'https://example.org/events' },
              { label: 'Give', href: 'https://example.org/give' },
            ],
          },
        ]}
        legal={[
          { label: 'Manage preferences', href: 'https://example.org/preferences' },
          { label: 'Unsubscribe', href: 'https://example.org/unsubscribe' },
          { label: 'Privacy', href: 'https://example.org/privacy' },
        ]}
        copyright="© 2026 Riverbend Land Trust, a 501(c)(3) nonprofit"
        colophon="You receive this because you joined the trust's mailing list."
        sitemapLabel="Site"
        legalLabel="Legal"
      />
    </Email>
  )
}
