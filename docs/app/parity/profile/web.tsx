'use client'

import * as React from 'react'
import { Link } from '@fairgarden/design/actions/link'
import {
  Profile,
  ProfileBio,
  ProfileDate,
  ProfileDetails,
  ProfileLinks,
  ProfileMember,
  ProfileName,
  ProfileNameLink,
  ProfilePortrait,
  ProfileRole,
  ProfileTeam,
  ProfileTeamPhoto,
} from '@fairgarden/design/content/profile'
import { AvatarFallback, AvatarImage } from '@fairgarden/design/feedback/avatar'
import { date, email, members, phone, square, type Content } from './content'

/** A case's web profile, built on the client as card's is, so its parts are the elements the Profile is handed. */
export function WebProfile({ content }: { content: Content }) {
  if (content.kind === 'team') {
    return (
      <div data-testid="profile">
        <Profile kind="team" primary={content.primary} secondary={content.secondary}>
          <ProfileTeam>
            {members.map((member) => (
              <ProfileMember key={member.name}>
                <ProfileTeamPhoto src={square} alt="" width={262} height={262} />
                <ProfileName>{member.name}</ProfileName>
                <ProfileRole>{member.role}</ProfileRole>
              </ProfileMember>
            ))}
          </ProfileTeam>
        </Profile>
      </div>
    )
  }
  const portrait = content.portrait ? (
    <ProfilePortrait>
      {content.portrait === 'photo' ? <AvatarImage src={square} alt="" /> : <AvatarFallback>{content.portrait}</AvatarFallback>}
    </ProfilePortrait>
  ) : null
  const name = content.name ? (
    <ProfileName>{content.link ? <ProfileNameLink href="https://example.org/people/maria">{content.name}</ProfileNameLink> : content.name}</ProfileName>
  ) : null
  const text = (
    <>
      {name}
      {content.role ? <ProfileRole>{content.role}</ProfileRole> : null}
      {content.bio ? <ProfileBio>{content.bio}</ProfileBio> : null}
      {content.links ? (
        <ProfileLinks>
          <li>
            <Link href={`mailto:${email}`}>{email}</Link>
          </li>
          <li>
            <Link href="tel:+18025550142">{phone}</Link>
          </li>
        </ProfileLinks>
      ) : null}
      {content.date ? <ProfileDate dateTime="2026-05-12">{date}</ProfileDate> : null}
    </>
  )
  return (
    <div data-testid="profile">
      <Profile kind={content.kind} primary={content.primary} secondary={content.secondary}>
        {portrait}
        {content.details ? <ProfileDetails>{text}</ProfileDetails> : text}
      </Profile>
    </div>
  )
}
