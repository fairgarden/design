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
import { Avatar, AvatarFallback } from '@fairgarden/design/feedback/avatar'

/** A stand-in for the app's QR code: any SVG or image goes in the code part. */
function Code() {
  return (
    <svg viewBox="0 0 7 7" role="img" aria-label="Check-in code">
      <path d="M0 0h3v3H0zM4 0h3v3H4zM0 4h3v3H0zM4 4h1v1H4zM6 4h1v1H6zM5 5h1v1H5zM4 6h1v1H4zM6 6h1v1H6z" fill="currentColor" />
    </svg>
  )
}

/** A two-sided card: the member on the front, the check-in code and its address on the back. */
export function MembershipCardTwoSided() {
  return (
    <MembershipCardSides aria-label="Membership card, front and back">
      <MembershipCard organization="Riverside Community Garden">
        <MembershipCardPhoto>
          <Avatar size="md"><AvatarFallback>MO</AvatarFallback></Avatar>
        </MembershipCardPhoto>
        <MembershipCardName>Maya Ortiz</MembershipCardName>
        <MembershipCardFacts>
          <MembershipCardFact label="Member no.">RCG-0412</MembershipCardFact>
          <MembershipCardFact label="Level">Household</MembershipCardFact>
          <MembershipCardFact label="Valid through" date="2027-12-31" />
        </MembershipCardFacts>
      </MembershipCard>
      <MembershipCardBack>
        <MembershipCardCode>
          <Code />
        </MembershipCardCode>
        <MembershipCardLink label="Can’t scan? Go to" href="https://example.org/c/RCG-0412" />
      </MembershipCardBack>
    </MembershipCardSides>
  )
}
