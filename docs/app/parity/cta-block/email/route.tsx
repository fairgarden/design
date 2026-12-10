import { parityEmail } from '../../parity'
import { cases } from '../cases'

export const dynamic = 'force-static'

/** The email side of the CTABlock parity cases (../../parity.tsx). */
export function GET() {
  return parityEmail(cases)
}
