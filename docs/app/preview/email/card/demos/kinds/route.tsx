import { emailResponse } from '@/components/emailResponse'
import { CardKinds } from '@/app/(lib)/email/card/demos/kinds/CardKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<CardKinds />)
}
