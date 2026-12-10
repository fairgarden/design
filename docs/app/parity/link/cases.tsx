import * as React from 'react'
import { Link } from '@fairgarden/design/actions/link'
import { Link as EmailLink } from '@fairgarden/design/email/link'
import { Text } from '@fairgarden/design/email/text'
import typeStyles from '@fairgarden/design/utils/type.module.css'
import type { ParityCases } from '../parity'
import { grounds } from '../grounds'

export const cases: ParityCases = {
  standalone: {
    web: () => (
      <Link kind="standalone" href="https://example.org">
        All Events
      </Link>
    ),
    email: () => (
      <EmailLink kind="standalone" href="https://example.org">
        All Events
      </EmailLink>
    ),
    targets: [{ web: { role: 'link', name: 'All Events' }, email: { role: 'link', name: 'All Events' }, checks: ['paint', 'type', 'decoration', 'box', 'text', 'hover'] }],
  },
  'nav-list': {
    ground: 'night',
    web: () => (
      <Link kind="nav" list href="https://example.org">
        Privacy
      </Link>
    ),
    email: () => (
      <EmailLink kind="nav" list href="https://example.org">
        Privacy
      </EmailLink>
    ),
    targets: [{ web: { role: 'link', name: 'Privacy' }, email: { role: 'link', name: 'Privacy' }, checks: ['paint', 'type', 'decoration', 'box', 'hover'] }],
  },
  nav: {
    web: () => (
      <Link kind="nav" href="https://example.org">
        Donate
      </Link>
    ),
    email: () => (
      <EmailLink kind="nav" href="https://example.org">
        Donate
      </EmailLink>
    ),
    targets: [{ web: { role: 'link', name: 'Donate' }, email: { role: 'link', name: 'Donate' }, checks: ['paint', 'type', 'decoration', 'box', 'hover'] }],
  },
}

// The inline link in body text on every ground and field, plain and muted.
for (const { id, ground, field } of grounds) {
  for (const muted of [false, true]) {
    cases[`inline${muted ? '-muted' : ''}-on-${id}`] = {
      ground,
      field,
      web: () => (
        <p className={typeStyles.typeBody}>
          Read <Link href="https://example.org" muted={muted}>the annual report</Link>.
        </p>
      ),
      email: () => (
        <Text>
          Read <EmailLink href="https://example.org" muted={muted}>the annual report</EmailLink>.
        </Text>
      ),
      targets: [
        {
          web: { role: 'link', name: 'the annual report' },
          email: { role: 'link', name: 'the annual report' },
          checks: ['paint', 'type', 'decoration', 'hover'],
        },
      ],
    }
  }
}
