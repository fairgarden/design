import { emailResponse } from '@/components/emailResponse'
import { QuoteBasic } from '@/app/(lib)/email/quote/demos/basic/QuoteBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<QuoteBasic />)
}
