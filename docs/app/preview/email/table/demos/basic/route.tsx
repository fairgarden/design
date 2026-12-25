import { emailResponse } from '@/components/emailResponse'
import { TableBasic } from '@/app/(lib)/email/table/demos/basic/TableBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<TableBasic />)
}
