import {
  MembershipCard,
  MembershipCardCode,
  MembershipCardFact,
  MembershipCardFacts,
  MembershipCardName,
  MembershipCardPhoto,
} from '@fairgarden/design/content/membership-card'
import { Avatar, AvatarFallback } from '@fairgarden/design/feedback/avatar'

/** A stand-in for the app's QR code: any SVG or image goes in `code`. */
function Code() {
  return (
    <svg viewBox="0 0 7 7" role="img" aria-label="Check-in code">
      <path d="M0 0h3v3H0zM4 0h3v3H4zM0 4h3v3H0zM4 4h1v1H4zM6 4h1v1H6zM5 5h1v1H5zM4 6h1v1H4zM6 6h1v1H6z" fill="currentColor" />
    </svg>
  )
}

/** A household member's card. */
export function MembershipCardCard() {
  return (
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
      <MembershipCardCode>
        <Code />
      </MembershipCardCode>
    </MembershipCard>
  )
}
