import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Text } from '@fairgarden/design/email/text'
import {
  Profile,
  ProfileBio,
  ProfileDate,
  ProfileMember,
  ProfileName,
  ProfilePortrait,
  ProfileRole,
  ProfileTeam,
  ProfileTeamPhoto,
} from '@fairgarden/design/email/profile'

const portrait = (id: string, size: number) => `https://images.unsplash.com/photo-${id}?w=${size * 2}&h=${size * 2}&fit=crop&crop=faces`

const board = [
  { id: '1500648767791-00dcc994a43e', name: 'Ben Okafor', role: 'Board chair' },
  { id: '1438761681033-6461ffad8d80', name: 'Mei Lin', role: 'Treasurer' },
  { id: '1507003211169-0a1dd7228f2d', name: 'Sam Rivera', role: 'Secretary' },
  { id: '1544005313-94ddf0286df2', name: 'Grace Adeyemi', role: 'Former board chair' },
]

export function ProfileTeamDemo() {
  return (
    <Email preview="Meet the board that will guide Riverbend through 2027." lang="en">
      <Section gap={5}>
        <Text type="h2">Meet your new board</Text>
        <Profile kind="byline">
          <ProfilePortrait>DK</ProfilePortrait>
          <ProfileName>By Dana Kim</ProfileName>
          <ProfileDate dateTime="2026-12-10">December 10, 2026</ProfileDate>
        </Profile>
        <Text>
          At the annual meeting, members elected four neighbors to lead Riverbend Land Trust through its next chapter. They
          bring decades of farming, finance and trail work between them.
        </Text>
        <Profile kind="team">
          <ProfileTeam>
            {board.map((member) => (
              <ProfileMember key={member.name}>
                <ProfileTeamPhoto src={portrait(member.id, 262)} alt="" width={262} height={262} />
                <ProfileName>{member.name}</ProfileName>
                <ProfileRole>{member.role}</ProfileRole>
              </ProfileMember>
            ))}
          </ProfileTeam>
        </Profile>
      </Section>
      <Ground preset="white">
        <Section>
          <Profile kind="author">
            <ProfilePortrait src={portrait('1544005313-94ddf0286df2', 40)} />
            <ProfileName>Grace Adeyemi</ProfileName>
            <ProfileBio>
              Grace chaired the board for six years and now leads the farmland committee. She still works the Saturday crew
              most weeks.
            </ProfileBio>
          </Profile>
        </Section>
      </Ground>
    </Email>
  )
}
