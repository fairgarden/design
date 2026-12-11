import { emailResponse } from '@/components/emailResponse'
import { SpecListReceipt } from '@/app/(lib)/email/spec-list/demos/receipt/SpecListReceipt'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SpecListReceipt />)
}
