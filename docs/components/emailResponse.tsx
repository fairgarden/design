import 'server-only'

import type * as React from 'react'
import { render } from 'react-email'

/**
 * An email demo's preview route (`app/preview/<docs path>/demos/<name>/route.tsx`):
 * the demo's Email rendered by React Email, as the HTML a client receives.
 */
export async function emailResponse(email: React.ReactElement) {
  const html = await render(email)
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } })
}
