import { emailResponse } from '@/components/emailResponse'
import { ProfileSignOff } from '@/app/(lib)/email/profile/demos/sign-off/ProfileSignOff'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ProfileSignOff />)
}
