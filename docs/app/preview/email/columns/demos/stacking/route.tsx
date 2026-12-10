import { emailResponse } from '@/components/emailResponse'
import { ColumnsStacking } from '@/app/(lib)/email/columns/demos/stacking/ColumnsStacking'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ColumnsStacking />)
}
