import { Email } from '@fairgarden/design/email/email'
import { Section } from '@fairgarden/design/email/section'
import {
  Profile,
  ProfileName,
  ProfileRole,
} from '@fairgarden/design/email/profile'

export function ProfileBasic() {
  return (
    <Email preview="A note from our stewardship director" lang="en">
      <Section gap={4}>
        <Profile kind="byline">
          <ProfileName>Ana Díaz</ProfileName>
          <ProfileRole>Stewardship director</ProfileRole>
        </Profile>
      </Section>
    </Email>
  )
}
