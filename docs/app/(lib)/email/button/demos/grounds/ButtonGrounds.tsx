import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Button } from '@fairgarden/design/email/button'
import { Inline } from '@fairgarden/design/email/inline'

function Pair() {
  return (
    <Inline>
      <Button href="https://example.org/donate" variant="solid">
        Donate Now
      </Button>
      <Button href="https://example.org/about">Read Our Story</Button>
    </Inline>
  )
}

export function ButtonGrounds() {
  return (
    <Email preview="Buttons on grounds" lang="en">
      <Section gap={5}>
        <Pair />
        <Ground kind="field" preset="forest">
          <Pair />
        </Ground>
        <Ground kind="field" preset="leaf">
          <Pair />
        </Ground>
      </Section>
      <Ground preset="night">
        <Section density="compact">
          <Pair />
        </Section>
      </Ground>
    </Email>
  )
}
