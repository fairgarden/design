import { Email } from '@fairgarden/design/email/email'
import { Button } from '@fairgarden/design/email/button'
import { Hero } from '@fairgarden/design/email/hero'
import { Section } from '@fairgarden/design/email/section'

export function HeroBasic() {
  return (
    <Email preview="The spring season opens" lang="en">
      <Section>
        <Hero
          title="Grown right here"
          lede="The spring season opens April 10."
          actions={
            <Button variant="solid" href="https://example.org/plots">
              Find a Plot
            </Button>
          }
        />
      </Section>
    </Email>
  )
}
