import * as React from 'react'
import { Container, Section as EmailSection } from 'react-email'

import { emailScope } from '../../utils/email/expand'
import { px, sizePx, spaceMargin, spaceSection } from '../../utils/email/tokens'
import { Stack, type StackGap } from '../stack/Stack'

/** Props for Section: its block space, its gap, and its alignment. */
export interface SectionProps {
  /**
   * The space above and below (`--fgd-space-section`), by the web's density
   * sets: `compact` 32 px, `default` 56 px, `spacious` 80 px; in print
   * (utils/print.css) `default` and `spacious` take 36 pt.
   */
  density?: 'compact' | 'default' | 'spacious'
  /** Which edges take that space. Default `both`. */
  padding?: 'both' | 'top' | 'bottom' | 'none'
  /** The space between the section's children, a `--size-px-*` step. Default `3` (16 px). */
  gap?: StackGap
  /** The children's alignment. Default `start`. */
  align?: 'start' | 'center'
  /** Styles for the column. */
  style?: React.CSSProperties
  children?: React.ReactNode
}

/**
 * The email's column (email only): React Email's Section and Container,
 * holding a band's content at the email's width, inset by
 * `--fgd-space-margin` on each side (24 px, 16 px below 480 px), its children
 * stacked with `gap` between them. Place Sections directly in Email, or in a
 * band Ground. In print the margin is 0, as the web's print tokens make it,
 * so the column takes the email's whole width.
 */
export function Section(props: SectionProps) {
  const { density = 'default', padding = 'both', gap, align = 'start', style, children } = props
  const scope = emailScope(props)
  const block = density === 'compact' ? sizePx[7] : density === 'spacious' ? sizePx[10] : spaceSection.wide
  // Print tokens (utils/print.css): --fgd-space-section, --size-px-8-5 and --size-px-10 are 36 pt; --size-px-7 keeps 32 px.
  const printBlock = density === 'compact' ? px(block) : '36pt'
  const edge = (value: string) => ({
    top: padding === 'both' || padding === 'top' ? value : '0',
    bottom: padding === 'both' || padding === 'bottom' ? value : '0',
  })
  const { top, bottom } = edge(px(block))
  const content = scope.width - 2 * spaceMargin.wide
  const inset = scope.styles.add({
    light: { paddingTop: top, paddingRight: px(spaceMargin.wide), paddingBottom: bottom, paddingLeft: px(spaceMargin.wide) },
    narrow: { paddingLeft: px(spaceMargin.narrow), paddingRight: px(spaceMargin.narrow) },
    // --fgd-space-margin is 0 in print.
    print: { paddingTop: edge(printBlock).top, paddingRight: '0', paddingBottom: edge(printBlock).bottom, paddingLeft: '0' },
  })
  // Without the margins the column is the email's width.
  const column = scope.styles.add({ light: { maxWidth: px(content) }, print: { maxWidth: px(scope.width) } })

  return (
    <EmailSection tdClassName={inset} style={{ padding: `${top} ${px(spaceMargin.wide)} ${bottom}` }}>
      {/* The width attribute holds the column in Outlook on Windows, which reads no max-width. */}
      <Container
        width={content}
        className={column}
        style={{ width: '100%', maxWidth: px(content), textAlign: align === 'center' ? 'center' : 'left', ...style }}
      >
        <Stack gap={gap} align={align}>
          {children}
        </Stack>
      </Container>
    </EmailSection>
  )
}
