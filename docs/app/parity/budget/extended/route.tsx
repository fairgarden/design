import { emailResponse } from '@/components/emailResponse'
import { Newsletter } from '../Newsletter'

export const dynamic = 'force-static'

/** The budget's newsletter with a testimonial name outside basic Latin, for the extended Latin faces (../test.ts). */
export function GET() {
  return emailResponse(<Newsletter name="Zofia Wąsowska" initials="ZW" />)
}
