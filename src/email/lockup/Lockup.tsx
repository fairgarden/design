import * as React from 'react'

import { Image } from '../image/Image'
import { Inline } from '../inline/Inline'
import { Text } from '../text/Text'

/** Props for Lockup: the mark and the name. */
export interface LockupProps {
  /** The organization's name, the wordmark beside the mark. */
  name: React.ReactNode
  /**
   * The mark: an image at an absolute URL, square, drawn for a light ground.
   * It sits on its plate (the ground in a light scope, the light ink in a
   * dark one). Without it, the name stands alone.
   */
  logo?: { src: string; alt?: string }
}

/** The mark's size: `--fgd-size-logo` (40 px). */
const logoPx = 40

/**
 * An organization's lockup (email only; the docs site's header lockup):
 * its mark on a round plate and its name in `type-kicker`, a `--size-px-2-5`
 * gap apart and centred on each other, for the head of an email or its
 * footer. The mark's `alt` is empty by default, since the name beside it
 * says the same; blocked, the mark leaves its plate and the name reads.
 */
export function Lockup(props: LockupProps) {
  const { name, logo } = props
  const wordmark = (
    <Text type="kicker" as="p">
      {name}
    </Text>
  )
  if (!logo) return wordmark
  return (
    <Inline gap="2-5">
      <Image src={logo.src} alt={logo.alt ?? ''} width={logoPx} height={logoPx} radius="round" plate />
      {wordmark}
    </Inline>
  )
}
