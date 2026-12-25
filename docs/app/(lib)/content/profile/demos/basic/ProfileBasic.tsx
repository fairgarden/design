import { AvatarFallback } from '@fairgarden/design/feedback/avatar'
import {
  Profile,
  ProfileBio,
  ProfileDetails,
  ProfileName,
  ProfilePortrait,
  ProfileRole,
} from '@fairgarden/design/content/profile'

export function ProfileBasic() {
  return (
    <Profile kind="bio">
      <ProfilePortrait>
        <AvatarFallback>AD</AvatarFallback>
      </ProfilePortrait>
      <ProfileDetails>
        <ProfileName>Ana Díaz</ProfileName>
        <ProfileRole>Stewardship lead</ProfileRole>
        <ProfileBio>She looks after the north beds and the orchard.</ProfileBio>
      </ProfileDetails>
    </Profile>
  )
}
