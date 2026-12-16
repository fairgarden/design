import { emailResponse } from '@/components/emailResponse'
import { MotionResults } from '@/app/(lib)/email/motion/demos/results/MotionResults'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<MotionResults />)
}
