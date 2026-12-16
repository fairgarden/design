import * as React from 'react'
import { Button } from '@fairgarden/design/email/button'
import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'
import { TextDiff } from '@fairgarden/design/email/text-diff'

const inForce = `Article 4. Meetings

Members meet on the first Sunday of every month, from April to October.

The board may call a special meeting with seven days' notice.

A quorum is ten members.`

const amended = `Article 4. Meetings

Members meet on the first Sunday of every month, from April to October.

The board may call a special meeting with fourteen days' notice, sent by email and posted at the gate.

A quorum is ten members, or a fifth of the membership if that is fewer.`

/** The notice that asks members to review an amendment: its redline, then the way to comment. */
export function TextDiffAmendment() {
  return (
    <Email preview="An amendment to Article 4 is open for comment" lang="en">
      <Section gap={5}>
        <Text type="h2">Proposed amendment to Article 4</Text>
        <Text>The board proposes these changes to how meetings are called. Comments are open until May 1; members vote at the May meeting.</Text>
        <TextDiff before={inForce} after={amended} deletedLabel="Deleted" insertedLabel="Inserted" />
        <Button href="https://example.org/bylaws/amendments/4" variant="solid">
          Review and comment
        </Button>
      </Section>
    </Email>
  )
}
