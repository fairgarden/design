import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import {
  Card,
  CardBody,
  CardTitle,
  CardTitleLink,
} from '@fairgarden/design/email/card'

export function CardBasic() {
  return (
    <Email preview="Join the night walk" lang="en">
      <Section gap={4}>
        <Card faced>
          <CardTitle>
            <CardTitleLink href="https://example.org/night-walk">
              Night walk
            </CardTitleLink>
          </CardTitle>
          <CardBody>Owls, moths and the smell of wet leaves.</CardBody>
        </Card>
      </Section>
    </Email>
  )
}
