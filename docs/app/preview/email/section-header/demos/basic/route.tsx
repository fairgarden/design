import { emailResponse } from '@/components/emailResponse'
import { SectionHeaderBasic } from '@/app/(lib)/email/section-header/demos/basic/SectionHeaderBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SectionHeaderBasic />)
}
