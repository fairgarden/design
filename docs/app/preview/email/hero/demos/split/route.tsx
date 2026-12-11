import { emailResponse } from '@/components/emailResponse'
import { HeroSplit } from '@/app/(lib)/email/hero/demos/split/HeroSplit'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<HeroSplit />)
}
