import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Badge } from '@fairgarden/design/email/badge'
import { Text } from '@fairgarden/design/email/text'

export function BadgeKinds() {
  return (
    <Email preview="This week on the trails" lang="en">
      <Section gap={4}>
        <Text type="h2">This week on the trails</Text>
        <Text type="bodyUi">
          Creek cleanup, Saturday at 9 am <Badge>New</Badge>
        </Text>
        <Text type="bodyUi">
          Native plant sale <Badge variant="solid">Featured</Badge>
        </Text>
        <Text type="bodyUi">
          Seed library sorting <Badge variant="static" secondary="grass">Volunteers</Badge>
        </Text>
        <Text type="bodyUi">
          <Badge variant="sticker">Members only</Badge> Early registration for the spring hike series
        </Text>
        <Text type="bodyUi">
          Your monthly gift <Badge status="success">Confirmed</Badge>
        </Text>
        <Text type="bodyUi">
          Your gala pledge <Badge status="warning">Pledge due</Badge>
        </Text>
        <Text type="bodyUi">
          Open trail crew shifts <Badge numeric>3</Badge>
        </Text>
      </Section>
    </Email>
  )
}
