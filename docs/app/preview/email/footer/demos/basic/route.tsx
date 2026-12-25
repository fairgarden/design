import { emailResponse } from '@/components/emailResponse'
import { FooterBasic } from '@/app/(lib)/email/footer/demos/basic/FooterBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<FooterBasic />)
}
