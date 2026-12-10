import * as React from 'react'
import { Separator } from '@fairgarden/design/foundations/separator'
import { Separator as EmailSeparator } from '@fairgarden/design/email/separator'
import type { ParityCases } from '../parity'

export const cases: ParityCases = {}

for (const variant of ['rule', 'hairline', 'doubleHair', 'ruleDot'] as const) {
  for (const ground of ['paper', 'tide', 'night'] as const) {
    cases[`${variant}-on-${ground}`] = {
      ground,
      web: () => (
        <div data-testid="line">
          <Separator variant={variant} />
        </div>
      ),
      email: () => (
        <div data-testid="line">
          <EmailSeparator variant={variant} />
        </div>
      ),
      targets: [{ web: { testId: 'line' }, email: { testId: 'line' }, checks: ['box'] }],
    }
  }
}
