import { emailResponse } from '@/components/emailResponse'
import { Newsletter } from './Newsletter'

/**
 * The budget's newsletter, as the HTML a client receives (./test.ts);
 * `?name=` sets the testimonial's name, for text outside basic Latin.
 */
export function GET(request: Request) {
  const name = new URL(request.url).searchParams.get('name')
  return emailResponse(name != null ? <Newsletter name={name} initials={name.slice(0, 1)} /> : <Newsletter />)
}
