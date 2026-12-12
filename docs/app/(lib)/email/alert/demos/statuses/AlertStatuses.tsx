import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Alert } from '@fairgarden/design/email/alert'

export function AlertStatuses() {
  return (
    <Email preview="Alerts in email" lang="en">
      <Section gap={5}>
        <Alert status="info" title="Office closed Monday." statusLabel="Information">
          Gifts made online still go through over the holiday.
        </Alert>
        <Alert status="success" title="Gift received." statusLabel="Success">
          Your $50 gift to the trail fund is already at work.
        </Alert>
        <Alert status="warning" title="Card expiring." statusLabel="Warning">
          The card on your monthly gift expires at the end of next month.
        </Alert>
        <Alert status="danger" title="Event full." statusLabel="Error">
          The May 14 creek cleanup has no open places left.
        </Alert>
      </Section>
    </Email>
  )
}
