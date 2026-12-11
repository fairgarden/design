import { emailResponse } from '@/components/emailResponse'
import { HeroMedia } from '@/app/(lib)/email/hero/demos/media/HeroMedia'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<HeroMedia />)
}
