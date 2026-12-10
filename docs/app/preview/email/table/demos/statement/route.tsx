import { emailResponse } from '@/components/emailResponse'
import { TableStatement } from '@/app/(lib)/email/table/demos/statement/TableStatement'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<TableStatement />)
}
