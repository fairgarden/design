import { emailResponse } from '@/components/emailResponse'
import { SectionDensity } from '@/app/(lib)/email/section/demos/density/SectionDensity'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SectionDensity />)
}
