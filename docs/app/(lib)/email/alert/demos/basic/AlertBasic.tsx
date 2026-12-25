import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import { Alert } from '@fairgarden/design/email/alert'

export function AlertBasic() {
  return (
    <Email preview="The north gate is closed" lang="en">
      <Section gap={4}>
        <Alert
          status="info"
          statusLabel="Information"
          title="The north gate is closed."
        >
          Use the gate on River Road until Friday.
        </Alert>
      </Section>
    </Email>
  )
}
