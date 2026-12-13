import * as React from 'react'
import { Alert } from '@fairgarden/design/email/alert'
import { Email } from '@fairgarden/design/email/email'
import { IndexRow, IndexRowDek, IndexRows, IndexRowTitle } from '@fairgarden/design/email/index-rows'
import { Link } from '@fairgarden/design/email/link'
import { Meter } from '@fairgarden/design/email/meter'
import { Quote, QuoteText } from '@fairgarden/design/email/quote'
import { Section } from '@fairgarden/design/email/section'
import { SpecGrid, SpecGridItem } from '@fairgarden/design/email/spec-grid'
import { SpecList, SpecListItem } from '@fairgarden/design/email/spec-list'
import { Stat, StatBlock } from '@fairgarden/design/email/stat'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@fairgarden/design/email/table'
import { Text } from '@fairgarden/design/email/text'
import { emailResponse } from '@/components/emailResponse'

/*
 * One passage in two emails: one in its own language, and one in a language
 * that runs the other way, where it says its own `lang` and `dir`. It lays
 * out the same in both (../test.ts). Each email is a route of this folder.
 */
const languages = {
  en: { lang: 'en', dir: 'ltr', words: ['Community garden', 'Open every morning to neighbors and volunteers', 'Name', 'Visitors', 'Read more'] },
  ar: { lang: 'ar', dir: 'rtl', words: ['حديقة المجتمع', 'تفتح أبوابها كل صباح للمتطوعين والجيران', 'الاسم', 'الزوار', 'اقرأ المزيد'] },
} as const

export function passageEmail({ passage, email }: { passage: keyof typeof languages; email: keyof typeof languages }) {
  const { lang, dir, words } = languages[passage]
  const [title, text, name, count, more] = words
  return emailResponse(
    <Email lang={languages[email].lang} preview={title}>
      <Section>
        <div data-passage lang={lang} dir={dir}>
          <Text type="h2">{title}</Text>
          <Text>{text}</Text>
          <Alert status="danger" statusLabel={more}>{text}</Alert>
          <Link kind="standalone" href="https://example.org">
            {more}
          </Link>
          <SpecList>
            <SpecListItem label={name}>{title}</SpecListItem>
          </SpecList>
          <SpecGrid>
            <SpecGridItem label={name} icon="link">
              {title}
            </SpecGridItem>
            <SpecGridItem label={count}>340</SpecGridItem>
          </SpecGrid>
          <StatBlock>
            <Stat label={count} value="340" delta="12%" deltaDirection="up" deltaLabel={more} />
            <Stat label={name} value="86" qualifier={text} />
          </StatBlock>
          <Meter label={count} value={340} max={500} threshold={400} />
          <Table strategy="fit">
            <TableHead>
              <TableRow>
                <TableHeaderCell>{name}</TableHeaderCell>
                <TableHeaderCell numeric>{count}</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableHeaderCell>{title}</TableHeaderCell>
                <TableCell numeric>340</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <IndexRows kind="ranked">
            <IndexRow rank={1}>
              <IndexRowTitle>{title}</IndexRowTitle>
              <IndexRowDek>{text}</IndexRowDek>
            </IndexRow>
          </IndexRows>
          <Quote kind="framed">
            <QuoteText>{text}</QuoteText>
          </Quote>
        </div>
      </Section>
    </Email>
  )
}
