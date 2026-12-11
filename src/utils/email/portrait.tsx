import * as React from 'react'
import { Column, Row } from 'react-email'

import { Image } from '../../email/image/Image'
import { ScopeChildren } from './expand'
import type { CascadeNode } from './cascade'
import { groundEmailScope, resolve, type EmailScope, type Read } from './scope'
import { borderPx, fluid, px, sizePx, type Responsive } from './tokens'

/** The Avatar sizes: `xs` 24, `sm` 32, `md` 40, `lg` 64, `xl` 128 px. */
export type PortraitSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

/**
 * The Avatar sizes (§10.12, §1.5.12): the diameter, the ring and the
 * initials. Up to 40 px a `--border-size-1` `--role-rule` ring; from 64 px
 * `--border-size-2` `--primary12`. Initials: --font-size-0 (12 px),
 * --font-size-1 (16 px), --font-size-4 (24 px), --fgd-font-size-display.
 */
const portraits: Record<PortraitSize, { size: number; ring: number; initials: Responsive<number> }> = {
  xs: { size: sizePx[5], ring: borderPx[1], initials: fluid(12, 12) },
  sm: { size: sizePx[7], ring: borderPx[1], initials: fluid(12, 12) },
  md: { size: 40, ring: borderPx[1], initials: fluid(16, 16) },
  lg: { size: sizePx[9], ring: borderPx[2], initials: fluid(24, 24) },
  xl: { size: 128, ring: borderPx[2], initials: fluid(34, 49) },
}

/**
 * An Avatar (§10.12) as a portrait in email, for Profile and Quote: the
 * frame and its ring around a photo (the email Image, `round`) or the
 * initials face, `--primary1` with `--primary12` caps in the UI sans at
 * weight 700, a nested white face [D144]. Blocked, a photo keeps its ring
 * and size and shows its alt text. Outlook on Windows draws it square. In
 * print (avatar.module.css) the ring is `--border-size-1`, the frame keeps
 * its diameter, and the photo prints grayscale (in color print, in color).
 * The frame sits in a one-cell table of its diameter: Outlook on Windows
 * ignores a div's width, and would draw the ring across its whole cell.
 */
export function portrait(
  scope: EmailScope,
  avatar: CascadeNode,
  options: { src?: string; alt?: string; size: PortraitSize; children?: React.ReactNode }
): React.ReactElement {
  const { src, alt = '', size, children } = options
  const { light, dark, print } = resolve(scope, avatar)
  const spec = portraits[size]
  const inner = spec.size - 2 * spec.ring
  // In print the ring is --border-size-1 and the frame keeps its diameter, so what it holds grows.
  const printInner = spec.size - 2 * borderPx[1]
  const ring = (read: Read): React.CSSProperties => ({ borderColor: read(spec.ring > 1 ? '--primary12' : '--role-rule') })
  const frameClass = scope.styles.add({
    light: ring(light),
    dark: ring(dark),
    print: { ...ring(print), borderWidth: px(borderPx[1]), width: px(printInner), height: px(printInner), filter: 'grayscale(1)' },
  })
  const frame: React.CSSProperties = {
    ...ring(light),
    display: 'block',
    width: px(inner),
    height: px(inner),
    borderWidth: px(spec.ring),
    borderStyle: 'solid',
    borderRadius: '50%',
    margin: 0,
    overflow: 'hidden',
  }

  // Pinned to its diameter at the start of the line (no `align`, which would float it).
  const pinned = (content: React.ReactNode) => (
    <Row width={spec.size} align={undefined} style={{ width: px(spec.size) }}>
      <Column width={spec.size} style={{ width: px(spec.size), padding: 0 }}>
        {content}
      </Column>
    </Row>
  )

  if (src) {
    if (frameClass && printInner !== inner) {
      scope.styles.addRaw('print', `${frameClass} img`, `.${frameClass} img{width:${px(printInner)}!important;height:${px(printInner)}!important}`, 'print')
    }
    return pinned(
      <div className={frameClass} style={frame}>
        <ScopeChildren scope={{ ...scope, chain: [...scope.chain, avatar] }}>
          <Image src={src} alt={alt} width={inner} height={inner} radius="round" />
        </ScopeChildren>
      </div>
    )
  }

  // The initials face: --primary1 with --primary12 caps, a nested white face [D144].
  const face = resolve(groundEmailScope({ ...scope, chain: [...scope.chain, avatar] }, { preset: 'white', kind: 'face' }).scope)
  const initials = (read: Read): React.CSSProperties => ({
    backgroundColor: read('--primary1'),
    color: read('--primary12'),
    fontFamily: read('--fgd-font-ui'),
  })
  return pinned(
    <div className={frameClass} style={frame}>
      <div
        className={scope.styles.add({
          light: initials(face.light),
          dark: initials(face.dark),
          print: { ...initials(face.print), width: px(printInner), height: px(printInner), lineHeight: px(printInner) },
          narrow: spec.initials.narrow !== spec.initials.wide ? { fontSize: px(spec.initials.narrow) } : undefined,
        })}
        style={{
          ...initials(face.light),
          width: px(inner),
          height: px(inner),
          borderRadius: '50%',
          fontSize: px(spec.initials.wide),
          fontWeight: 700,
          lineHeight: px(inner),
          letterSpacing: 0,
          textTransform: 'uppercase',
          textAlign: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  )
}
