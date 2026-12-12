import { passageEmail } from '../passage'

export const dynamic = 'force-static'

/** The Arabic passage in an English email (../passage.tsx). */
export function GET() {
  return passageEmail({ passage: 'ar', email: 'en' })
}
