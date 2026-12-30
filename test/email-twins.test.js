import assert from 'node:assert/strict'
import { test } from 'node:test'
import React, { createElement as h } from 'react'
import { render } from 'react-email'

import { eventTime } from '../src/data/event-calendar/calendar.ts'
import { AddToCalendar } from '../src/email/add-to-calendar/index.ts'
import { Alert } from '../src/email/alert/index.ts'
import { Button } from '../src/email/button/index.ts'
import { Email } from '../src/email/email/index.ts'
import { Ground } from '../src/email/ground/index.ts'
import { Link } from '../src/email/link/index.ts'
import { List } from '../src/email/list/index.ts'
import {
  MembershipCard,
  MembershipCardBack,
  MembershipCardCode,
  MembershipCardLink,
  MembershipCardName,
  MembershipCardSides,
} from '../src/email/membership-card/index.ts'
import { Motion, MotionTally, MotionTallyRow } from '../src/email/motion/index.ts'
import { stacks } from '../src/email/spec-list/leader.tsx'
import { Text } from '../src/email/text/index.ts'
import { TextDiff } from '../src/email/text-diff/index.ts'
import { Transaction, TransactionList } from '../src/email/transaction-list/index.ts'

const email = (lang, ...children) => render(h(Email, { preview: 'Test', lang }, ...children))

test('an email redline keys its marks, and a left-out stretch prints its paragraphs', async () => {
  const unchanged = ['Alpha.', 'Beta.', 'Gamma.', 'Delta.']
  const html = await email(
    'en',
    h(TextDiff, {
      before: [...unchanged, 'The quorum is ten.'].join('\n\n'),
      after: [...unchanged, 'The quorum is twelve.'].join('\n\n'),
      context: 1,
      deletedLabel: 'Deleted',
      insertedLabel: 'Inserted',
      unchangedLabel: (count) => `${count} unchanged`,
    })
  )
  assert.match(html, /data-diff-key[^>]*>.*<del[^>]*>Deleted<\/del>.*<ins[^>]*>Inserted<\/ins>/s)
  assert.match(html, />3 unchanged</)
  // The folded paragraphs are there for print only, and out of the plain-text version.
  assert.match(html, /data-skip-in-text="true"[^>]*>.*Alpha\..*Gamma\./s)
  assert.match(html, /<del[^>]*>ten<\/del>.*<ins[^>]*>twelve<\/ins>/s)
})

test('an email redline’s insertion is the success green in any theme, and the ink on a green ground', async () => {
  const line = async (ground, scales) => {
    const diff = h(TextDiff, { before: 'Ten.', after: 'Twelve.', deletedLabel: 'Deleted', insertedLabel: 'Inserted', ...scales })
    const html = await email('en', ground ? h(Ground, { preset: ground, kind: 'field' }, diff) : diff)
    const style = html.match(/<ins[^>]*style="([^"]*)"/)[1]
    return { line: style.match(/text-decoration-color:([^;]+)/)[1], ink: style.match(/(?:^|;)color:([^;]+)/)[1] }
  }
  assert.equal((await line()).line, '#218358')
  assert.equal((await line(undefined, { primary: 'mauve', secondary: 'purple' })).line, '#218358')
  assert.equal((await line('royal')).line, '#3dd68c')
  for (const ground of ['leaf', 'forest']) {
    const { line: color, ink } = await line(ground)
    assert.equal(color, ink, ground)
  }
})

test('an email transaction list writes its dates and signed amounts in the locale', async () => {
  const html = await email(
    'de-DE',
    h(TransactionList, { label: 'März', currency: 'EUR' }, h(Transaction, { date: '2027-03-02', amount: -84 }, 'Saatgut'), h(Transaction, { date: '2027-03-05', amount: 250 }, 'Spende'))
  )
  assert.match(html, /02\.03\.2027/)
  assert.match(html, /-84,00\s€/)
  assert.match(html, /\+250,00\s€/)
})

test('an email tally lines its rows up in one table, each bar its share', async () => {
  const html = await email(
    'en',
    h(Motion, { title: 'To adopt', status: 'adopted', statusLabel: 'Adopted' }, h(MotionTally, null, h(MotionTallyRow, { label: 'For', count: 3 }), h(MotionTallyRow, { label: 'Against', count: 1 })))
  )
  assert.equal(html.match(/<tr><td[^>]*>For<\/td>|<tr><td[^>]*>Against<\/td>/g)?.length, 2)
  assert.match(html, /width:75%/)
  assert.match(html, /width:25%/)
})

test('add to calendar refuses a data: file and links both calendars', async () => {
  const event = { title: 'Work day', start: '2027-04-10T09:00:00-04:00', end: '2027-04-10T12:00:00-04:00' }
  const words = { googleLabel: 'Google', outlookLabel: 'Outlook', fileLabel: 'File' }
  await assert.rejects(email('en', h(AddToCalendar, { event, ...words, fileHref: 'data:text/calendar,x' })), /data: links/)
  const html = await email('en', h(AddToCalendar, { event, ...words, fileHref: 'https://example.org/e.ics' }))
  assert.match(html, /calendar\.google\.com\/calendar\/render\?action=TEMPLATE/)
  assert.match(html, /outlook\.live\.com/)
  assert.match(html, /href="https:\/\/example\.org\/e\.ics"/)
})

test('an event time is written in its own zone, whatever the server’s', () => {
  const event = { start: '2027-04-10T09:00:00-04:00', end: '2027-04-10T12:00:00-04:00' }
  const time = (timeZone, locale = 'en-US') => eventTime({ ...event, timeZone }, { locale })
  assert.match(time('America/New_York'), /April 10, 2027.*9:00.*12:00/)
  assert.match(time('Europe/Paris'), /3:00.*6:00/)
  // With the zone's name, in the locale's words, for a reader who lives in another.
  assert.match(time('America/New_York'), /ET$/)
  assert.match(time('Asia/Tokyo'), /Japan Time$/)
  assert.match(time('Asia/Tokyo', 'de'), /Japan \(Ortszeit\)$/)
  // As a page or an email in that language writes its other dates.
  assert.match(time('America/New_York', 'ht'), /^samedi 10 avril 2027/)
  assert.match(time('America/New_York', 'ar_US'), /10 أبريل 2027/)
})

test('the email card sizes its code by face, and writes the code’s address out', async () => {
  const html = await email(
    'en',
    h(
      MembershipCardSides,
      null,
      h(MembershipCard, { organization: 'Garden' }, h(MembershipCardName, null, 'Maya'), h(MembershipCardCode, { src: 'https://example.org/front.png', alt: 'Front code' })),
      h(MembershipCardBack, null, h(MembershipCardLink, { href: 'https://www.example.org/c/42/', label: 'Or go to' }), h(MembershipCardCode, { src: 'https://example.org/back.png', alt: 'Back code' }))
    )
  )
  assert.match(html, /alt="Front code"[^>]*width="64"|width="64"[^>]*alt="Front code"/)
  assert.match(html, /alt="Back code"[^>]*width="120"|width="120"[^>]*alt="Back code"/)
  // The back's code comes first, whatever order its parts came in.
  assert.ok(html.indexOf('Back code') < html.indexOf('Or go to'))
  assert.match(html, />example\.org\/c\/42</)
})

test('an email list keeps a fragment of words and a link as one item', async () => {
  const html = await email(
    'en',
    h(
      List,
      { kind: 'number' },
      h('span', null, 'Meet at the trailhead.'),
      h(React.Fragment, null, 'Then a walk with our ', h(Link, { href: 'https://example.org/ecologist' }, 'staff ecologist'), '.')
    )
  )
  assert.equal(html.match(/<li[ >]/g)?.length, 2)
})

test('an email leader line stacks only where its label and value do not fit', () => {
  const pair = (label, value) => stacks({ content: label, role: 'label' }, { content: value, role: 'bodyUi' })
  assert.equal(pair('Amount', '$250.00'), false)
  // 317 px with its leader: on one line at 360 px, as on the web, but too long for a 320 px phone.
  assert.equal(pair('Payment method', 'Visa ending in 4242'), 'guard')
  assert.equal(pair('Payment method', h('span', null, 'Visa ending in ', h('strong', null, 4242))), 'guard')
  assert.equal(pair('When', 'Saturday, April 10, 9:00 AM to 12:00 PM'), true)
  assert.equal(pair('Where', 'Riverside Community Garden, 11 Orchard Street, behind the library, by the blue gate'), 'always')
})

test('the action of an alert prints, with its address', async () => {
  const action = h(Button, { href: 'https://www.example.org/account/cards?utm_source=mail' }, 'Update Card')
  const html = await email('en', h(Alert, { status: 'danger', statusLabel: 'Error', title: 'Payment declined.', action }, 'Your gift did not go through.'))
  assert.match(html, />\(example\.org\/account\/cards\)</)
  for (const [, rules] of html.matchAll(/@media print\{(.*?)<\/style>/gs)) assert.doesNotMatch(rules, /display:none/)
})

test('muted small text is heavier on screen, where its ink is pale, and not on paper', async () => {
  const html = await email('en', h(Text, { type: 'small', muted: true }, 'Photo: Ana Díaz'))
  const [, className, weight] = html.match(/<p class="([^"]+)" style="[^"]*font-weight:(\d+)[^"]*">Photo/)
  assert.equal(weight, '600')
  assert.match(html, new RegExp(`@media print.*\\.${className}\\{[^}]*font-weight:400`, 's'))
})
