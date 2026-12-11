import { emailResponse } from '@/components/emailResponse'
import { HeroOpening } from '@/app/(lib)/email/hero/demos/opening/HeroOpening'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<HeroOpening />)
}
