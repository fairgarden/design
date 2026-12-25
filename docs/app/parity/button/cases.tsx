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
          Read Our Story
        </Button>
      ),
      email: () => (
        <EmailButton href="https://example.org" variant={variant}>
          Read Our Story
        </EmailButton>
      ),
      targets: [{ web: { role: 'link', name: 'Read Our Story' }, email: { role: 'link', name: 'Read Our Story' }, checks: ['paint', 'hover'] }],
    }
  }
}

// A leading glyph, --size-px-3 from the label, --size-px-2 on a small button.
for (const size of ['sm', 'md'] as const) {
  for (const variant of ['text', 'outline'] as const) {
    cases[`${variant}-${size}-icon`] = {
      web: () => (
        <Button variant={variant} size={size} icon="add" render={<a href={href} />} nativeButton={false}>
          Add Filter
        </Button>
      ),
      email: () => (
        <EmailButton href="https://example.org" variant={variant} size={size} icon="add">
          Add Filter
        </EmailButton>
      ),
      targets: [{ web: { role: 'link', name: 'Add Filter' }, email: { role: 'link', name: 'Add Filter' }, checks: ['paint', 'type', 'box', 'text'] }],
    }
  }
}
