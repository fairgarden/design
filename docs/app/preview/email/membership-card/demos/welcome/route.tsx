import { emailResponse } from '@/components/emailResponse'
import { MembershipCardWelcome } from '@/app/(lib)/email/membership-card/demos/welcome/MembershipCardWelcome'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<MembershipCardWelcome />)
}
