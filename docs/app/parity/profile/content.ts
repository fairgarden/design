/** The profile parity cases' people and parts (shared by cases.tsx and web.tsx). */

/** A flat square portrait stand-in, so no case waits on the network. */
export const square =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">' +
      '<rect width="400" height="400" fill="#c9b99a"/>' +
      '<circle cx="200" cy="230" r="110" fill="#7a6a4f"/>' +
      '</svg>'
  )

export const name = 'Maria Ortega'
export const role = 'Volunteer coordinator'
export const bio = 'Maria runs the Saturday crews at the Mill Road garden and answers every volunteer question, usually before lunch.'
export const email = 'maria@riverbend.org'
export const phone = '(802) 555-0142'
export const byline = 'By Dana Kim'
export const date = 'May 12, 2026'

/** A case: its kind and parts; each part is left out when not given. */
export interface Content {
  kind: 'byline' | 'author' | 'bio' | 'team'
  /** Initials, or `photo` for the square stand-in. */
  portrait?: string
  name?: string
  /** Wraps the name in a name link. */
  link?: boolean
  role?: string
  bio?: string
  links?: boolean
  date?: boolean
  /** Uses ProfileDetails (the bio row's column). */
  details?: boolean
  primary?: 'slate'
  secondary?: 'blue'
}

/** The team's members. */
export const members = [
  { name: 'Ben Okafor', role: 'Trail crew lead' },
  { name: 'Mei Lin', role: 'Board chair' },
  { name: 'Sam Rivera', role: 'Former board chair' },
]
