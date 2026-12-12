import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Meter } from '@fairgarden/design/email/meter'
import { Text } from '@fairgarden/design/email/text'

const dollars: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }

export function MeterCampaign() {
  return (
    <Email preview="We're at $32,400 of $50,000" lang="en">
      <Section gap={5}>
        <Text type="h2">Spring appeal</Text>
        <Text>
          Thank you: 412 neighbors have given so far. A $10,000 match from the Alder Foundation unlocks when we reach $40,000.
        </Text>
        <Meter
          label="Raised"
          value={32400}
          max={50000}
          threshold={40000}
          format={dollars}
          formatValue={(raised) => `${raised} of $50,000`}
        />
        <Meter label="Trail fund" value={50000} max={50000} format={dollars} status="success" statusText="Goal met" />
      </Section>
    </Email>
  )
}
