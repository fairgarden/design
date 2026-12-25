import { emailResponse } from '@/components/emailResponse'
import { ButtonBasic } from '@/app/(lib)/email/button/demos/basic/ButtonBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ButtonBasic />)
}
