import * as React from 'react'
import { markAsElement, Text } from 'react-email'

type TextProps = React.ComponentPropsWithoutRef<typeof Text>

const zero = new Set<unknown>([0, '0', '0px'])

/** The four margins `style` sets, in the order it sets them (as React Email's Text reads them). */
function sides(style: React.CSSProperties) {
  const result: Record<'marginTop' | 'marginRight' | 'marginBottom' | 'marginLeft', unknown> = {
    marginTop: undefined,
    marginRight: undefined,
    marginBottom: undefined,
    marginLeft: undefined,
  }
  for (const [key, value] of Object.entries(style)) {
    if (key === 'margin') {
      const [top, right = top, bottom = top, left = right] = String(value).trim().split(/\s+/)
      Object.assign(result, { marginTop: top, marginRight: right, marginBottom: bottom, marginLeft: left })
    } else if (key in result) {
      result[key as keyof typeof result] = value
    }
  }
  return result
}

/**
 * React Email's Text with its margins written once: it expands a `margin`
 * into all four sides after the shorthand, so every paragraph would carry
 * `margin:0` and the four zeros again. Here the sides it would write are
 * passed as sides: top and bottom as given (React Email's 16 px where
 * not), the left and right only where they aren't zero (a paragraph's own).
 */
export const Paragraph = React.forwardRef<HTMLParagraphElement, TextProps>(function Paragraph({ style, ...props }, ref) {
  const { margin: _margin, marginTop: _top, marginRight: _right, marginBottom: _bottom, marginLeft: _left, ...rest } = style ?? {}
  const margins = sides(style ?? {})
  const compact = {
    ...rest,
    marginTop: margins.marginTop,
    marginBottom: margins.marginBottom,
    ...(margins.marginLeft != null && !zero.has(margins.marginLeft) ? { marginLeft: margins.marginLeft } : null),
    ...(margins.marginRight != null && !zero.has(margins.marginRight) ? { marginRight: margins.marginRight } : null),
  } as React.CSSProperties
  return <Text ref={ref} {...props} style={compact} />
})
markAsElement(Paragraph)
