import { parityEmail } from '../../../parity'
import { cases } from '../../cases'

export const dynamic = 'force-static'

/** The email side of the Add to Calendar parity cases rendered for color print. */
export function GET() {
  return parityEmail(cases, 'color')
}
