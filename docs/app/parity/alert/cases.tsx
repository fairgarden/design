import * as React from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Alert as EmailAlert } from '@fairgarden/design/email/alert'
import { Button as EmailButton } from '@fairgarden/design/email/button'
import type { ParityCase, ParityCases } from '../parity'
import type { StyleChecks } from '../expectStyles'
import { grounds } from '../grounds'

export const cases: ParityCases = {}
export const styles: StyleChecks = {}

type Status = 'info' | 'success' | 'warning' | 'danger'

const lead = 'Payment declined.'
const message = 'Your monthly gift to the trail fund did not go through.'
const action = 'Update Card'

interface Options {
  title?: boolean
  body?: boolean
  withAction?: boolean
  ground?: (typeof grounds)[number]['ground']
  field?: (typeof grounds)[number]['field']
}

const statusLabels: Record<Status, string> = {
  info: 'Information',
  success: 'Success',
  warning: 'Warning',
  danger: 'Error',
}

function add(id: string, status: Status, options: Options = {}) {
  const { title = true, body = true, withAction = false, ground, field } = options
  const targets: ParityCase['targets'] = [{ web: { testId: 'alert' }, email: { testId: 'alert' }, checks: ['box', 'text'] }]
  if (title) targets.push({ web: { text: lead }, email: { text: lead }, checks: ['paint', 'type', 'box'] })
  if (body) targets.push({ web: { text: message }, email: { text: message }, checks: ['paint', 'type'] })
  if (withAction) targets.push({ web: { role: 'button', name: action }, email: { role: 'link', name: action }, checks: ['paint', 'box'], emailPrints: true })
  cases[id] = {
    ground,
    field,
    web: () => (
      <div data-testid="alert">
        <Alert
          status={status}
          statusLabel={statusLabels[status]}
          title={title ? lead : undefined}
          action={withAction ? <Button variant="outline">{action}</Button> : undefined}
        >
          {body ? <span>{message}</span> : null}
        </Alert>
      </div>
    ),
    email: () => (
      <div data-testid="alert">
        <EmailAlert
          status={status}
          statusLabel={statusLabels[status]}
          title={title ? lead : undefined}
          action={withAction ? <EmailButton href="https://example.org/give">{action}</EmailButton> : undefined}
        >
          {body ? <span>{message}</span> : null}
        </EmailAlert>
      </div>
    ),
    targets,
  }
  // The bar (the root's start border; the email's first cell) and the glyph.
  styles[id] = [
    { web: '[data-testid="alert"] > div', email: '[data-testid="alert"] td', properties: ['border-left-color', 'border-left-width', 'padding-left'] },
    { web: '[data-testid="alert"] svg', email: '[data-testid="alert"] svg', properties: ['color', 'fill', 'stroke', 'width'] },
  ]
}

// Every status on paper; title only, message only, and with its action.
for (const status of ['info', 'success', 'warning', 'danger'] as const) add(status, status)
add('title-only', 'success', { body: false })
add('message-only', 'info', { title: false })
add('action', 'danger', { withAction: true })

// Warning and danger on every ground and field.
for (const { id, ground, field } of grounds) {
  add(`warning-on-${id}`, 'warning', { ground, field })
  add(`danger-on-${id}`, 'danger', { ground, field, withAction: id === 'night' || id === 'forest' })
}
