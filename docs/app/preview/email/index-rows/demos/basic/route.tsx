import { emailResponse } from '@/components/emailResponse'
import { IndexRowsBasic } from '@/app/(lib)/email/index-rows/demos/basic/IndexRowsBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<IndexRowsBasic />)
}
