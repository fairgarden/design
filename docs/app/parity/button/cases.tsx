import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Button as EmailButton } from '@fairgarden/design/email/button'
import type { ParityCases } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {}

// Every build, size and the destructive compounds, on paper. The web twin navigates, as every
// email button does (an action button doesn't print).
const href = 'https://example.org'

for (const variant of ['solid', 'outline', 'text'] as const) {
  for (const size of ['sm', 'md', 'lg', 'xl'] as const) {
    for (const destructive of [false, true]) {
      const id = `${variant}-${size}${destructive ? '-destructive' : ''}`
      cases[id] = {
        web: () => (
          <Button variant={variant} size={size} destructive={destructive} render={<a href={href} />} nativeButton={false}>
            Give Monthly
          </Button>
        ),
        email: () => (
          <EmailButton href="https://example.org" variant={variant} size={size} destructive={destructive}>
            Give Monthly
          </EmailButton>
        ),
        targets: [
          {
            web: { role: 'link', name: 'Give Monthly' },
            email: { role: 'link', name: 'Give Monthly' },
            checks: ['paint', 'type', 'box', 'text', 'hover'],
          },
        ],
      }
    }
  }
}

// The solid and outline builds on every ground and field.
for (const { id, ground, field } of grounds) {
  for (const variant of ['solid', 'outline'] as const) {
    cases[`${variant}-on-${id}`] = {
      ground,
      field,
      web: () => (
        <Button variant={variant} render={<a href={href} />} nativeButton={false}>
          Learn More
        </Button>
      ),
      email: () => (
        <EmailButton href="https://example.org" variant={variant}>
          Learn More
        </EmailButton>
      ),
      targets: [{ web: { role: 'link', name: 'Learn More' }, email: { role: 'link', name: 'Learn More' }, checks: ['paint', 'hover'] }],
    }
  }
}
