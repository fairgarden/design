import { emailResponse } from '@/components/emailResponse'
import { AlertAction } from '@/app/(lib)/email/alert/demos/action/AlertAction'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<AlertAction />)
}
