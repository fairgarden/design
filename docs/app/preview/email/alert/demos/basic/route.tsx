import { emailResponse } from '@/components/emailResponse'
import { AlertBasic } from '@/app/(lib)/email/alert/demos/basic/AlertBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<AlertBasic />)
}
