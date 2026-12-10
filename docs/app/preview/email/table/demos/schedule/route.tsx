import { emailResponse } from '@/components/emailResponse'
import { TableSchedule } from '@/app/(lib)/email/table/demos/schedule/TableSchedule'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<TableSchedule />)
}
