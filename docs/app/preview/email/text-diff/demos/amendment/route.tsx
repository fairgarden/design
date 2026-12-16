import { emailResponse } from '@/components/emailResponse'
import { TextDiffAmendment } from '@/app/(lib)/email/text-diff/demos/amendment/TextDiffAmendment'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<TextDiffAmendment />)
}
