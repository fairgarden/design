import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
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
} from '@fairgarden/design/email/membership-card'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

/** The app serves each member's code as a PNG; a stand-in here. */
const code = '/email/demo-code.png'

/** A new member's welcome: their card, front and back, to show at the gate or print. */
export function MembershipCardWelcome() {
  return (
    <Email preview="Your membership card" lang="en">
      <Section gap={5}>
        <Text type="h2">Welcome to the garden, Maya</Text>
        <Text>Show this card at the gate, or print it: cut around both sides, fold on the dashed line, and it fits a wallet.</Text>
        <MembershipCardSides>
          <MembershipCard organization="Riverside Community Garden">
            <MembershipCardPhoto>MO</MembershipCardPhoto>
            <MembershipCardName>Maya Ortiz</MembershipCardName>
            <MembershipCardFacts>
              <MembershipCardFact label="Member no.">RCG-0412</MembershipCardFact>
              <MembershipCardFact label="Level">Household</MembershipCardFact>
              <MembershipCardFact label="Valid through" date="2027-12-31" />
            </MembershipCardFacts>
          </MembershipCard>
          <MembershipCardBack>
            <MembershipCardCode src={code} alt="Check-in code" />
            <MembershipCardLink label="Can’t scan? Go to" href="https://example.org/c/RCG-0412" />
          </MembershipCardBack>
        </MembershipCardSides>
      </Section>
    </Email>
  )
}
