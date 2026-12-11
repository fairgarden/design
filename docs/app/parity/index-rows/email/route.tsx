import { parityEmail } from '../../parity'
import { cases } from '../cases'

/** The email side of the IndexRows parity cases (../../parity.tsx); `?print=color` renders it for color print. */
export function GET(request: Request) {
  return parityEmail(cases, new URL(request.url).searchParams.get('print') === 'color' ? 'color' : 'mono')
}
