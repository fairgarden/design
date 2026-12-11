'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Hero, type HeroProps } from '@fairgarden/design/page/hero'
import typeRoles from '@fairgarden/design/utils/type.module.css'
import type { BandPreset } from '@fairgarden/design/foundations/ground'
import { action, alt, caption, eyebrow, lede, photo, title, twin, type Content } from './content'

/**
 * A case's web hero. The parity block insets its content by the page
 * margin, as the email's column is inset; the hero is a band with its own
 * container, so it takes the margin back and its container is the column.
 * Built on the client: a server component hands the Buttons' `render`
 * anchors over as lazy references, which the Button can't read the `href`
 * of, so it would keep Base UI's `role="button"`.
 */
export function WebHero({ content, preset }: { content: Content; preset?: BandPreset }) {
  const actions =
    content.actions === 'xl' ? (
      <Button variant="solid" size="xl" render={<a href="https://example.org/receipt" />} nativeButton={false}>
        {action}
      </Button>
    ) : content.actions ? (
      <>
        {/* Navigating Buttons, as every email button is: an action button doesn't print. */}
        <Button variant="solid" size="lg" render={<a href="https://example.org/give" />} nativeButton={false}>
          {action}
        </Button>
        {content.actions === 'two' ? (
          <Button size="lg" render={<a href="https://example.org/report" />} nativeButton={false}>
            {twin}
          </Button>
        ) : null}
      </>
    ) : undefined
  const common = {
    preset,
    primary: content.primary,
    secondary: content.secondary,
    transactional: content.actions === 'xl',
    wayfinding: content.eyebrow ? (
      <p className={typeRoles.typeEyebrow} style={{ margin: 0, color: 'var(--primary12)' }}>
        {eyebrow}
      </p>
    ) : undefined,
    title,
    lede: content.lede ? lede : undefined,
    actions,
    caption: content.caption ? caption : undefined,
  }
  const image = content.photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- the email's twin is a plain img
    <img src={photo} alt={content.photo === 'decorative' ? '' : alt} width={552} height={368} />
  ) : undefined
  const props = (content.kind === 'split' ? { ...common, kind: 'split', photo: image } : { ...common, photo: image }) as HeroProps
  return (
    <div data-testid="hero" style={{ marginInline: 'calc(-1 * var(--fgd-space-margin))' }}>
      <Hero {...props} />
    </div>
  )
}

