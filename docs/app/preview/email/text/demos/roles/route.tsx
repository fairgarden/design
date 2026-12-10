import { emailResponse } from '@/components/emailResponse'
import { TextRoles } from '@/app/(lib)/email/text/demos/roles/TextRoles'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<TextRoles />)
}
