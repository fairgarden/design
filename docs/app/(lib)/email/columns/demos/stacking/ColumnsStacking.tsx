import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Columns } from '@fairgarden/design/email/columns'
import { Section } from '@fairgarden/design/email/section'
import { Stack } from '@fairgarden/design/email/stack'
import { Text } from '@fairgarden/design/email/text'

const places = [
  ['Mill Road', 'Floodplain planting, 600 seedlings.'],
  ['Alder Creek', 'Willow staking along the bank.'],
  ['North Meadow', 'Seed collection for the fall.'],
]

export function ColumnsStacking() {
  return (
    <Email preview="Columns" lang="en">
      <Section>
        <Columns>
          {places.map(([place, work]) => (
            <Stack key={place} gap={1}>
              <Text type="subhead">{place}</Text>
              <Text type="bodyUi" tone="muted">
                {work}
              </Text>
            </Stack>
          ))}
        </Columns>
      </Section>
    </Email>
  )
}
