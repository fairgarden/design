import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Lockup } from '@fairgarden/design/email/lockup'
import { Section } from '@fairgarden/design/email/section'

const logo = { src: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=96&h=96&fit=crop' }

export function LockupGrounds() {
  return (
    <Email preview="Lockups" lang="en">
      <Section gap={5}>
        <Lockup name="Riverbend Land Trust" logo={logo} />
        <Lockup name="Riverbend Land Trust" />
      </Section>
      <Ground preset="night">
        <Section density="compact">
          <Lockup name="Riverbend Land Trust" logo={logo} />
        </Section>
      </Ground>
    </Email>
  )
}
