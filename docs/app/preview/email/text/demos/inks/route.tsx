import { emailResponse } from '@/components/emailResponse'
import { TextInks } from '@/app/(lib)/email/text/demos/inks/TextInks'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<TextInks />)
}
