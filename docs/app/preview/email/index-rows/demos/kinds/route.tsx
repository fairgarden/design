import { emailResponse } from '@/components/emailResponse'
import { IndexRowsKinds } from '@/app/(lib)/email/index-rows/demos/kinds/IndexRowsKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<IndexRowsKinds />)
}
