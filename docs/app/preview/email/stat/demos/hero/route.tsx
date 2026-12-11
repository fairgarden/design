import { emailResponse } from '@/components/emailResponse'
import { StatHero } from '@/app/(lib)/email/stat/demos/hero/StatHero'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<StatHero />)
}
