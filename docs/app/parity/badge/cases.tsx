import * as React from 'react'
import { Badge } from '@fairgarden/design/feedback/badge'
import { Badge as EmailBadge } from '@fairgarden/design/email/badge'
import type { ParityCases } from '../parity'
import type { StyleChecks } from '../expectStyles'
import { grounds } from '../grounds'

export const cases: ParityCases = {}
export const styles: StyleChecks = {}

type Kind = Pick<React.ComponentProps<typeof EmailBadge>, 'variant' | 'status' | 'numeric' | 'secondary'>

// The badge shrink-wraps in an inline-flex block on both sides, so the block's box is the pill's (top-aligned: on whole pixels).
const wrap = (badge: React.ReactNode) => (
  <div data-testid="badge" style={{ display: 'inline-flex', verticalAlign: 'top' }}>
    {badge}
  </div>
)

function add(id: string, kind: Kind, text: string, scope: { ground?: (typeof grounds)[number]['ground']; field?: (typeof grounds)[number]['field'] } = {}) {
  const props = kind as React.ComponentProps<typeof Badge>
  const emailProps = kind as React.ComponentProps<typeof EmailBadge>
  cases[id] = {
    ...scope,
    web: () => wrap(<Badge {...props}>{text}</Badge>),
    email: () => wrap(<EmailBadge {...emailProps}>{text}</EmailBadge>),
    targets: [
      { web: { text }, email: { text }, checks: ['paint', 'type', 'box'] },
      { web: { testId: 'badge' }, email: { testId: 'badge' }, checks: ['box', 'text'] },
    ],
  }
  styles[id] = [
    {
      web: '[data-testid="badge"] > *',
      email: '[data-testid="badge"] > *',
      properties: ['border-top-color', 'border-left-color', 'border-top-width', 'background-color', 'color', 'height'],
    },
    ...(kind.status
      ? [{ web: '[data-testid="badge"] svg', email: '[data-testid="badge"] svg', properties: ['color', 'fill', 'stroke', 'width', 'height'] }]
      : []),
  ]
}

// Every kind on paper; a solid pill on a scale with no step-9 text ink takes the static fill.
add('outline', {}, 'New')
add('solid', { variant: 'solid' }, 'Featured')
add('solid-taxonomy', { variant: 'solid', secondary: 'teal' }, 'Trail work')
add('solid-red', { variant: 'solid', secondary: 'red' }, 'Urgent')
add('static', { variant: 'static', secondary: 'grass' }, 'Volunteers')
add('sticker', { variant: 'sticker' }, 'Members only')
for (const status of ['info', 'success', 'warning', 'danger'] as const) add(`status-${status}`, { status }, 'Pledge due')
add('numeric', { numeric: true }, '3')
add('numeric-wide', { numeric: true }, '128')

// The outline, solid, sticker and a status badge on every ground and field.
for (const { id, ground, field } of grounds) {
  add(`outline-on-${id}`, {}, 'New', { ground, field })
  add(`solid-on-${id}`, { variant: 'solid' }, 'Featured', { ground, field })
  add(`sticker-on-${id}`, { variant: 'sticker' }, 'Members only', { ground, field })
  add(`warning-on-${id}`, { status: 'warning' }, 'Pledge due', { ground, field })
}
