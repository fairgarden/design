import { passageEmail } from '../passage'

export const dynamic = 'force-static'

/** The Arabic passage in an Arabic email (../passage.tsx). */
export function GET() {
  return passageEmail({ passage: 'ar', email: 'ar' })
}
