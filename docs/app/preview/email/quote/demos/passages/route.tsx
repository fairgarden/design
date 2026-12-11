import { emailResponse } from '@/components/emailResponse'
import { QuotePassages } from '@/app/(lib)/email/quote/demos/passages/QuotePassages'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<QuotePassages />)
}
