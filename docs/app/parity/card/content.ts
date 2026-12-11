/** A flat 3:2 photo stand-in, so no case waits on the network. */
export const photo =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">' +
      '<rect width="600" height="400" fill="#b8c4a8"/>' +
      '<path d="M0 300 170 170l120 100 100-70 210 170v30H0z" fill="#5f6f4e"/>' +
      '</svg>'
  )

export const title = 'Spring planting day'

export type Kind = { kind?: 'editorial'; faced?: boolean } | { kind: 'block' } | { kind: 'entry' }

/** A case's parts: each is left out when not given. */
export interface Content {
  /** The title; default `title`. */
  title?: string
  media?: boolean
  kicker?: string
  meta?: string
  body?: string
  footer?: 'link' | 'button'
  disabled?: boolean
  primary?: 'slate'
  secondary?: 'blue'
}
