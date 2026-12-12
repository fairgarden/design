import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Alert } from '@fairgarden/design/email/alert'
import { Button } from '@fairgarden/design/email/button'
import { Text } from '@fairgarden/design/email/text'

export function AlertAction() {
  return (
    <Email preview="Your monthly gift didn't go through" lang="en">
      <Section gap={5}>
        <Text type="h2">Your monthly gift</Text>
        <Alert
          status="danger"
          title="Payment declined."
          action={<Button href="https://example.org/account/payment">Update Card</Button>}
          statusLabel="Error"
        >
          Your $25 gift for June didn&apos;t go through. Update your card by June 30 to keep your gift going.
        </Alert>
      </Section>
    </Email>
  )
}
