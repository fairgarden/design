import { emailResponse } from '@/components/emailResponse'
import { LinkKinds } from '@/app/(lib)/email/link/demos/kinds/LinkKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<LinkKinds />)
}
