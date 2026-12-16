import { emailResponse } from '@/components/emailResponse'
import { TransactionListReceipt } from '@/app/(lib)/email/transaction-list/demos/receipt/TransactionListReceipt'

export const dynamic = 'force-static'

export function GET() {
  return emailResponse(<TransactionListReceipt />)
}
