import * as React from 'react'

import { isPhoneNumber } from '../phoneNumber'
import type { EmailScope } from './scope'

/**
 * `text` in its own order where it is a phone number in right-to-left text,
 * else as it is. A span, where the web has a `<bdi>`: Gmail, Outlook and
 * Yahoo drop that element. Its style says the same as its `dir`, which GMX
 * and WEB.DE drop.
 */
export function phoneNumber(text: React.ReactNode, scope: EmailScope): React.ReactNode {
  if (scope.dir !== 'rtl' || !isPhoneNumber(text)) return text
  return (
    <span dir="ltr" style={{ direction: 'ltr', unicodeBidi: 'isolate' }}>
      {text}
    </span>
  )
}
