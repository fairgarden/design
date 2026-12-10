import * as React from 'react'
import { Link as EmailLink } from '@fairgarden/design/email/link'
import {
  Profile as EmailProfile,
  ProfileBio as EmailProfileBio,
  ProfileDate as EmailProfileDate,
  ProfileDetails as EmailProfileDetails,
  ProfileLinks as EmailProfileLinks,
  ProfileMember as EmailProfileMember,
  ProfileName as EmailProfileName,
  ProfileNameLink as EmailProfileNameLink,
  ProfilePortrait as EmailProfilePortrait,
  ProfileRole as EmailProfileRole,
  ProfileTeam as EmailProfileTeam,
  ProfileTeamPhoto as EmailProfileTeamPhoto,
} from '@fairgarden/design/email/profile'
import type { Check, ParityCases, Target } from '../parity'
import { grounds } from '../grounds'
import { bio, byline, date, email, members, name, phone, role, square, type Content } from './content'
import { WebProfile } from './web'

/** A case's email profile, the twin of WebProfile. */
function EmailCase({ content }: { content: Content }) {
  if (content.kind === 'team') {
    return (
      <div data-testid="profile">
        <EmailProfile kind="team" primary={content.primary} secondary={content.secondary}>
          <EmailProfileTeam>
            {members.map((member) => (
              <EmailProfileMember key={member.name}>
                <EmailProfileTeamPhoto src={square} alt="" width={262} height={262} />
                <EmailProfileName>{member.name}</EmailProfileName>
                <EmailProfileRole>{member.role}</EmailProfileRole>
              </EmailProfileMember>
            ))}
          </EmailProfileTeam>
        </EmailProfile>
      </div>
    )
  }
  const portrait = content.portrait ? (
    content.portrait === 'photo' ? (
      <EmailProfilePortrait src={square} />
    ) : (
      <EmailProfilePortrait>{content.portrait}</EmailProfilePortrait>
    )
  ) : null
  const nameNode = content.name ? (
    <EmailProfileName>
      {content.link ? <EmailProfileNameLink href="https://example.org/people/maria">{content.name}</EmailProfileNameLink> : content.name}
    </EmailProfileName>
  ) : null
  const text = (
    <>
      {nameNode}
      {content.role ? <EmailProfileRole>{content.role}</EmailProfileRole> : null}
      {content.bio ? <EmailProfileBio>{content.bio}</EmailProfileBio> : null}
      {content.links ? (
        <EmailProfileLinks>
          <li>
            <EmailLink href={`mailto:${email}`}>{email}</EmailLink>
          </li>
          <li>
            <EmailLink href="tel:+18025550142">{phone}</EmailLink>
          </li>
        </EmailProfileLinks>
      ) : null}
      {content.date ? <EmailProfileDate dateTime="2026-05-12">{date}</EmailProfileDate> : null}
    </>
  )
  return (
    <div data-testid="profile">
      <EmailProfile kind={content.kind} primary={content.primary} secondary={content.secondary}>
        {portrait}
        {content.details ? <EmailProfileDetails>{text}</EmailProfileDetails> : text}
      </EmailProfile>
    </div>
  )
}

const target = (web: Target, checks: Check[]) => ({ web, email: web, checks })

/** Each part's ink and type; the initials' face and place in the ring; the links' inks and hover. */
function targets(content: Content) {
  if (content.kind === 'team') {
    return members.flatMap((member) => [
      target({ role: 'heading', name: member.name }, ['paint', 'type']),
      target({ text: member.role }, ['paint', 'type']),
    ])
  }
  const list = []
  if (content.portrait && content.portrait !== 'photo') list.push(target({ text: content.portrait }, ['paint', 'type', 'box', 'text']))
  if (content.name) {
    if (content.link) list.push(target({ role: 'link', name: content.name }, ['paint', 'type', 'decoration', 'hover']))
    else if (content.kind === 'byline') list.push(target({ text: content.name }, ['paint', 'type']))
    else list.push(target({ role: 'heading', name: content.name }, ['paint', 'type']))
  }
  if (content.role) list.push(target({ text: content.role }, ['paint', 'type']))
  if (content.bio) list.push(target({ text: content.bio }, ['paint', 'type', 'box']))
  if (content.links) {
    list.push(target({ role: 'link', name: email }, ['paint', 'type', 'decoration', 'hover']))
    list.push(target({ role: 'link', name: phone }, ['paint', 'type', 'decoration']))
  }
  if (content.date) list.push(target({ text: date }, ['paint', 'type']))
  return list
}

const contents: Record<string, Content> = {
  byline: { kind: 'byline', portrait: 'DK', name: byline, date: true },
  'byline-plain': { kind: 'byline', name: byline, date: true },
  author: { kind: 'author', portrait: 'MO', name, bio },
  'author-photo': { kind: 'author', portrait: 'photo', name, bio },
  bio: { kind: 'bio', portrait: 'MO', details: true, name, role, bio, links: true },
  'bio-photo': { kind: 'bio', portrait: 'photo', details: true, name, role, bio },
  'bio-link': { kind: 'bio', portrait: 'MO', details: true, name, link: true, role },
  // The sign-off and the coordinator's contact: the details alone.
  'sign-off': { kind: 'bio', details: true, name, role },
  contact: { kind: 'bio', details: true, name, role, links: true },
  'bio-colors': { kind: 'bio', portrait: 'MO', details: true, name, role, bio, links: true, primary: 'slate', secondary: 'blue' },
  team: { kind: 'team' },
}

export const cases: ParityCases = {}

// Every build, plain and with each part, on paper.
for (const [id, content] of Object.entries(contents)) {
  cases[id] = {
    web: () => <WebProfile content={content} />,
    email: () => <EmailCase content={content} />,
    targets: targets(content),
  }
}

// The byline and the bio row on every ground and field.
for (const { id, ground, field } of grounds) {
  for (const name of ['byline', 'bio'] as const) {
    const content = contents[name]
    cases[`${name}-on-${id}`] = {
      ground,
      field,
      web: () => <WebProfile content={content} />,
      email: () => <EmailCase content={content} />,
      targets: targets(content),
    }
  }
}
