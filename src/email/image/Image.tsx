import * as React from 'react'
import { Img } from 'react-email'

import { emailScope } from '../../utils/email/expand'
import { altText } from '../../utils/email/image'
import { resolve, type Read } from '../../utils/email/scope'
import { px, radiusPx } from '../../utils/email/tokens'

/** Props for Image: the picture, its size and its frame. */
export interface ImageProps {
  /** The picture, at an absolute URL a mail client can fetch. */
  src: string
  /**
   * What the picture shows, for readers who can't see it and for the many
   * clients that block images until asked (Outlook, Thunderbird), which
   * show it in the picture's place, set as a caption; `''` for decoration.
   */
  alt: string
  /** Its width in px: the width it shows at, and the attribute Outlook on Windows sizes it by (and a blocked image keeps). */
  width: number
  /** Its height in px at that width (an attribute too). */
  height: number
  /** Scale with its column, never past `width`, keeping its ratio (a photo across a narrow phone). Default `false`. */
  fill?: boolean
  /**
   * The frame's corners: `none` (default), `frame` (`--radius-2-25`, a
   * photo's, as the web Figure's photo kind) or `round` (a circle, as a
   * portrait or a logo mark).
   */
  radius?: 'none' | 'frame' | 'round'
  /**
   * Art drawn for a light ground (a logo's ink shapes) sits on a plate: the
   * ground in a light scope, the scope's light ink (`--primary12`) in a
   * dark one, as the docs lockup puts its mark. Default `false`.
   */
  plate?: boolean
}

/**
 * A picture (email only; on the web an `<img>` sits in a Figure, a Card or
 * an Avatar): React Email's Img, at its own size or filling its column,
 * with the system's photo and round frames. Images are blocked in many
 * clients until the reader allows them, so `alt` is required and the email
 * must read without them: the image keeps its `width` and `height`
 * attributes, so its box holds the layout, and its alt text reads as a
 * caption (`type-caption` in `--role-muted`). A plate prints white, unless
 * the email prints in color.
 */
export function Image(props: ImageProps) {
  const { src, alt, width, height, fill = false, radius = 'none', plate = false } = props
  const scope = emailScope(props)
  const { light, dark, print } = resolve(scope)
  // The plate follows the scope's scheme: a page ground's plate turns with the reader's mode (the reader
  // says which it is: with `appearance: 'light'` the dark reader is the light one); print is light.
  // The alt text, where the image is blocked, reads as a caption.
  const paint = (read: Read): React.CSSProperties => {
    const darkPlate = scope.value.scheme === 'dark' || (scope.value.scheme === 'page' && read.mode === 'dark')
    return { ...altText(read), ...(plate ? { backgroundColor: read(darkPlate ? '--primary12' : '--role-ground') } : null) }
  }
  const className = scope.styles.add({ light: paint(light), dark: paint(dark), print: paint(print) })
  const borderRadius = radius === 'round' ? '50%' : radius === 'frame' ? px(radiusPx['2-25']) : undefined

  return (
    <Img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={className}
      style={{
        ...(fill ? { width: '100%', maxWidth: px(width), height: 'auto' } : { width: px(width), height: px(height) }),
        ...(borderRadius ? { borderRadius } : null),
        ...paint(light),
      }}
    />
  )
}
