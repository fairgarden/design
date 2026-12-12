import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Meter } from '@fairgarden/design/email/meter'

export function MeterKinds() {
  return (
    <Email preview="Meters in email" lang="en">
      <Section gap={6}>
        <Meter kind="steps" label="Trail crew shifts filled" value={3} max={5} format={{}} formatValue={(filled) => `${filled} of 5`} />
        <Meter kind="ring" label="Seedlings planted" value={72} />
        <Meter kind="ordinal" label="Fire danger" value={2} stops={['Low', 'Moderate', 'High', 'Extreme']} />
        <Meter label="Camp places" value={46} max={50} format={{}} threshold={45} status="warning" statusText="Near limit" />
      </Section>
    </Email>
  )
}
