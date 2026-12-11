import { emailResponse } from '@/components/emailResponse'
import { ButtonGrounds } from '@/app/(lib)/email/button/demos/grounds/ButtonGrounds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ButtonGrounds />)
}
