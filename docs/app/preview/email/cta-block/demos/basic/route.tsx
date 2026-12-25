import { emailResponse } from '@/components/emailResponse'
import { CTABlockBasic } from '@/app/(lib)/email/cta-block/demos/basic/CTABlockBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<CTABlockBasic />)
}
