import { emailResponse } from '@/components/emailResponse'
import { SectionHeaderGrounds } from '@/app/(lib)/email/section-header/demos/grounds/SectionHeaderGrounds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SectionHeaderGrounds />)
}
