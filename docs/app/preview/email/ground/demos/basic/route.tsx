import { emailResponse } from '@/components/emailResponse'
import { GroundBasic } from '@/app/(lib)/email/ground/demos/basic/GroundBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<GroundBasic />)
}
