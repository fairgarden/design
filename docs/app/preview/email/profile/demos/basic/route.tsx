import { emailResponse } from '@/components/emailResponse'
import { ProfileBasic } from '@/app/(lib)/email/profile/demos/basic/ProfileBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ProfileBasic />)
}
