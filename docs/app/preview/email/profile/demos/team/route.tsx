import { emailResponse } from '@/components/emailResponse'
import { ProfileTeamDemo } from '@/app/(lib)/email/profile/demos/team/ProfileTeamDemo'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ProfileTeamDemo />)
}
