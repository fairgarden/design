import { passageEmail } from '../passage'

export const dynamic = 'force-static'

/** The English passage in an Arabic email (../passage.tsx). */
export function GET() {
  return passageEmail({ passage: 'en', email: 'ar' })
}
