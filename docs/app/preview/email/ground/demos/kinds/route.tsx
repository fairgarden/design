import { emailResponse } from '@/components/emailResponse'
import { GroundKinds } from '@/app/(lib)/email/ground/demos/kinds/GroundKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<GroundKinds />)
}
