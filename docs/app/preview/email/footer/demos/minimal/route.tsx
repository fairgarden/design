import { emailResponse } from '@/components/emailResponse'
import { FooterMinimal } from '@/app/(lib)/email/footer/demos/minimal/FooterMinimal'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<FooterMinimal />)
}
