import * as React from 'react'
import { Email } from '@fairgarden/design/email/email'
import { Ground } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { Link } from '@fairgarden/design/email/link'
import { Text } from '@fairgarden/design/email/text'
import {
  Profile,
  ProfileBio,
  ProfileDetails,
  ProfileLinks,
  ProfileName,
  ProfilePortrait,
  ProfileRole,
} from '@fairgarden/design/email/profile'

export function ProfileSignOff() {
  return (
    <Email preview="You’re on the schedule for Saturday’s trail crew." lang="en">
      <Section gap={5}>
        <Text type="lead">You’re on the schedule for Saturday’s trail crew at Heron Bend, 9 am to noon.</Text>
        <Text>We’ll meet at the north lot. Wear sturdy shoes and bring water; we have gloves and tools for everyone.</Text>
        <Text>With gratitude,</Text>
        <Profile kind="bio">
          <ProfileDetails>
            <ProfileName as="p">Dana Kim</ProfileName>
            <ProfileRole>Executive director</ProfileRole>
          </ProfileDetails>
        </Profile>
      </Section>
      <Ground preset="white">
        <Section gap={5}>
          <Text type="itemhead" as="h2">
            Questions?
          </Text>
          <Profile kind="bio">
            <ProfilePortrait src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=128&h=128&fit=crop&crop=faces" />
            <ProfileDetails>
              <ProfileName>Maria Ortega</ProfileName>
              <ProfileRole>Volunteer coordinator</ProfileRole>
              <ProfileBio>Maria runs the Saturday crews and is happy to help with anything before the day.</ProfileBio>
              <ProfileLinks>
                <Link href="mailto:maria@riverbend.org">maria@riverbend.org</Link>
                <Link href="tel:+18025550142">(802) 555‑0142</Link>
              </ProfileLinks>
            </ProfileDetails>
          </Profile>
        </Section>
      </Ground>
    </Email>
  )
}
