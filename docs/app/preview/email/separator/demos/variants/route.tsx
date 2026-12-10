import { emailResponse } from '@/components/emailResponse'
import { SeparatorVariants } from '@/app/(lib)/email/separator/demos/variants/SeparatorVariants'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<SeparatorVariants />)
}
