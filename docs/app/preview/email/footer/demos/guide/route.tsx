import { emailResponse } from '@/components/emailResponse'
import { FooterGuide } from '@/app/(lib)/email/footer/demos/guide/FooterGuide'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<FooterGuide />)
}
