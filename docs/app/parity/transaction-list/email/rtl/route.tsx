import { parityEmail } from '../../../parity'
import { cases } from '../../cases'

export const dynamic = 'force-static'

/** The email side of the Transaction List parity cases rendered right to left. */
export function GET() {
  return parityEmail(cases, 'mono', 'rtl')
}
