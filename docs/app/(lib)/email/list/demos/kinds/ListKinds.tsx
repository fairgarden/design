import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Link } from '@fairgarden/design/email/link'
import { List } from '@fairgarden/design/email/list'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'

export function ListKinds() {
  return (
    <Email preview="Lists" lang="en">
      <Section gap={3}>
        <Text type="subhead">What to bring</Text>
        <List type="bodyUi">
          {['Water and a snack', 'Boots you don’t mind muddy', 'Gloves, if you have them']}
        </List>
        <Text type="subhead">How the day runs</Text>
        <List kind="number">
          <>Meet at the Mill Road trailhead at 9 a.m.</>
          <>Plant along the floodplain until noon.</>
          <>
            Lunch at the barn, then a walk with our <Link href="https://example.org/ecologist">staff ecologist</Link>.
          </>
        </List>
      </Section>
    </Email>
  )
}
