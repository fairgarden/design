import { emailResponse } from '@/components/emailResponse'
import { HeroBasic } from '@/app/(lib)/email/hero/demos/basic/HeroBasic'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<HeroBasic />)
}
