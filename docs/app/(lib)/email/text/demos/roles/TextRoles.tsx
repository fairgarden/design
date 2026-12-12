import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Text, type TypeRole } from '@fairgarden/design/email/text'

const roles: TypeRole[] = [
  'displayXl', 'display', 'h2', 'itemhead', 'kicker', 'subhead', 'lead', 'quote', 'body', 'bodyUi',
  'secondaryName', 'footnote', 'fieldLabel', 'label', 'eyebrow', 'caption', 'small', 'data', 'stat', 'statCompact', 'marquee',
]

export function TextRoles() {
  return (
    <Email preview="Type roles" lang="en">
      <Section gap={3}>
        {roles.map((role) => (
          <Text key={role} type={role} as="p">
            {role === 'stat' || role === 'statCompact' ? '1,240' : `Restoring the floodplain (${role})`}
          </Text>
        ))}
      </Section>
    </Email>
  )
}
