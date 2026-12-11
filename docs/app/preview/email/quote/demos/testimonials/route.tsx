import { emailResponse } from '@/components/emailResponse'
import { QuoteTestimonials } from '@/app/(lib)/email/quote/demos/testimonials/QuoteTestimonials'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<QuoteTestimonials />)
}
