import { passageEmail } from '../passage'

export const dynamic = 'force-static'

/** The English passage in an English email (../passage.tsx). */
export function GET() {
  return passageEmail({ passage: 'en', email: 'en' })
}
