import { emailResponse } from '@/components/emailResponse'
import { LockupGrounds } from '@/app/(lib)/email/lockup/demos/grounds/LockupGrounds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<LockupGrounds />)
}
