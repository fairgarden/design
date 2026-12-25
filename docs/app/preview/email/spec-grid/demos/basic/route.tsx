import { emailResponse } from '@/components/emailResponse'
import { SpecGridBasic } from '@/app/(lib)/email/spec-grid/demos/basic/SpecGridBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SpecGridBasic />)
}
