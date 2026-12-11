import { emailResponse } from '@/components/emailResponse'
import { ListKinds } from '@/app/(lib)/email/list/demos/kinds/ListKinds'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<ListKinds />)
}
