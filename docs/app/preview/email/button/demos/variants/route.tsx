import { emailResponse } from '@/components/emailResponse'
import { ButtonVariants } from '@/app/(lib)/email/button/demos/variants/ButtonVariants'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ButtonVariants />)
}
