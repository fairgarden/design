/** The hero parity cases' words, photo and parts (shared by cases.tsx and web.tsx). */
export { photo } from '../card/content'

export const eyebrow = 'Donation receipt'
export const title = 'Thank you for your gift, Maria'
export const lede = 'Your gift of $250 arrived on December 9. We’re so grateful you chose to give.'
export const action = 'Give to the Spring Appeal'
export const twin = 'See Where It Goes'
export const caption = 'Volunteers at the Mill Road garden. Photo: J. Lee'
export const alt = 'Volunteers planting a raised bed'

/** A case's parts: each is left out when not given. */
export interface Content {
  kind?: 'editorial' | 'split'
  eyebrow?: boolean
  lede?: boolean
  /** One `solid` pill, or the pill and its outline twin; `xl`: the transactional pill. */
  actions?: 'one' | 'two' | 'xl'
  photo?: 'photo' | 'decorative'
  caption?: boolean
  primary?: 'slate'
  secondary?: 'blue'
}

