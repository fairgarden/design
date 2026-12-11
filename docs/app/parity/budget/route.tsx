import { emailResponse } from '@/components/emailResponse'
import { Newsletter } from './Newsletter'

export const dynamic = 'force-static'

/** The budget's newsletter, as the HTML a client receives (./test.ts). */
export function GET() {
  return emailResponse(<Newsletter />)
}
