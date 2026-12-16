import * as React from 'react'
import {
  MembershipCard,
  MembershipCardBack,
  MembershipCardCode,
  MembershipCardFact,
  MembershipCardFacts,
  MembershipCardLink,
  MembershipCardName,
  MembershipCardPhoto,
  MembershipCardSides,
} from '@fairgarden/design/content/membership-card'
import {
  MembershipCard as EmailMembershipCard,
  MembershipCardBack as EmailMembershipCardBack,
  MembershipCardCode as EmailMembershipCardCode,
  MembershipCardFact as EmailMembershipCardFact,
  MembershipCardFacts as EmailMembershipCardFacts,
  MembershipCardLink as EmailMembershipCardLink,
  MembershipCardName as EmailMembershipCardName,
  MembershipCardPhoto as EmailMembershipCardPhoto,
  MembershipCardSides as EmailMembershipCardSides,
} from '@fairgarden/design/email/membership-card'
import { Avatar, AvatarFallback } from '@fairgarden/design/feedback/avatar'
import type { Check, ParityCases, Target } from '../parity'
import type { StyleChecks } from '../expectStyles'
import { square } from '../profile/content'

export const cases: ParityCases = {}
export const styles: StyleChecks = {}

const text = (value: string, checks: Check[]) => ({ web: { text: value } as Target, email: { text: value } as Target, checks })
const href = 'https://example.org/c/RCG-0412'

// The faces (a section on the web, a table in the email) and the codes.
const faceParts: StyleChecks[string] = [
  {
    web: 'section:not(:has(section))',
    email: 'table[data-card-face]',
    properties: ['width', 'border-top-width', 'border-top-color', 'background-color', 'border-top-left-radius'],
  },
  { web: 'img[alt="Check-in code"]', email: 'img[alt="Check-in code"]', properties: ['width', 'height'] },
]

const front = (
  <MembershipCard organization="Riverside Community Garden">
    <MembershipCardPhoto>
      <Avatar size="md">
        <AvatarFallback>MO</AvatarFallback>
      </Avatar>
    </MembershipCardPhoto>
    <MembershipCardName>Maya Ortiz</MembershipCardName>
    <MembershipCardFacts>
      <MembershipCardFact label="Member no.">RCG-0412</MembershipCardFact>
      <MembershipCardFact label="Valid through" date="2027-12-31" />
    </MembershipCardFacts>
    <MembershipCardCode>
      {/* eslint-disable-next-line @next/next/no-img-element -- the email's code is a plain img */}
      <img src={square} alt="Check-in code" />
    </MembershipCardCode>
  </MembershipCard>
)

const emailFront = (
  <EmailMembershipCard organization="Riverside Community Garden">
    <EmailMembershipCardPhoto>MO</EmailMembershipCardPhoto>
    <EmailMembershipCardName>Maya Ortiz</EmailMembershipCardName>
    <EmailMembershipCardFacts>
      <EmailMembershipCardFact label="Member no.">RCG-0412</EmailMembershipCardFact>
      <EmailMembershipCardFact label="Valid through" date="2027-12-31" />
    </EmailMembershipCardFacts>
    <EmailMembershipCardCode src={square} alt="Check-in code" />
  </EmailMembershipCard>
)

for (const { id, ground, field } of [{ id: 'paper' }, { id: 'night', ground: 'night' as const }, { id: 'forest', field: 'forest' as const }]) {
  cases[`front-${id}`] = {
    ground,
    field,
    web: () => front,
    email: () => emailFront,
    targets: [
      text('Riverside Community Garden', ['paint', 'type']),
      text('Maya Ortiz', ['paint', 'type', 'box']),
      text('Member no.', ['paint', 'type']),
      text('RCG-0412', ['paint', 'type']),
      text('Dec 31, 2027', ['paint', 'type']),
    ],
  }
  styles[`front-${id}`] = faceParts

  cases[`back-${id}`] = {
    ground,
    field,
    web: () => (
      <MembershipCardSides>
        {front}
        <MembershipCardBack>
          <MembershipCardCode>
            {/* eslint-disable-next-line @next/next/no-img-element -- the email's code is a plain img */}
            <img src={square} alt="Check-in code" />
          </MembershipCardCode>
          <MembershipCardLink label="Can’t scan? Go to" href={href} />
        </MembershipCardBack>
      </MembershipCardSides>
    ),
    email: () => (
      <EmailMembershipCardSides>
        {emailFront}
        <EmailMembershipCardBack>
          <EmailMembershipCardCode src={square} alt="Check-in code" />
          <EmailMembershipCardLink label="Can’t scan? Go to" href={href} />
        </EmailMembershipCardBack>
      </EmailMembershipCardSides>
    ),
    targets: [
      text('Can’t scan? Go to', ['paint', 'type', 'box']),
      { web: { role: 'link', name: 'example.org/c/RCG-0412' }, email: { role: 'link', name: 'example.org/c/RCG-0412' }, checks: ['paint', 'type'] },
    ],
  }
  styles[`back-${id}`] = [
    { web: '[role="group"] > section:last-child', email: '[role="group"] > div:last-child table[data-card-face]', properties: ['width', 'border-top-width', 'background-color'] },
    { web: '[role="group"] > section:last-child img', email: '[role="group"] > div:last-child img', properties: ['width', 'height'] },
  ]
}
