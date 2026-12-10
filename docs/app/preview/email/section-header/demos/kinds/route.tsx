import { emailResponse } from '@/components/emailResponse'
import { SectionHeaderKinds } from '@/app/(lib)/email/section-header/demos/kinds/SectionHeaderKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SectionHeaderKinds />)
}
