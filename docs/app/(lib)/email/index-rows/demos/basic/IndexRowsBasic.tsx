import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import {
  IndexRow,
  IndexRows,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/email/index-rows'

export function IndexRowsBasic() {
  return (
    <Email preview="Coming up this winter" lang="en">
      <Section gap={4}>
        <IndexRows kind="event">
          <IndexRowsList>
            <IndexRow date="Jan 24">
              <IndexRowTitle>
                <IndexRowTitleLink href="https://example.org/seed-swap">
                  Seed swap and potluck
                </IndexRowTitleLink>
              </IndexRowTitle>
            </IndexRow>
          </IndexRowsList>
        </IndexRows>
      </Section>
    </Email>
  )
}
