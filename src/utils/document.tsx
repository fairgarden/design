import * as React from 'react'

import { emailScales } from './email/colors'
import { presets, type FieldPreset } from './presets'
import type { RadixScale } from './scales'

/*
 * The document's own tags [D248]: what a root layout puts in <head>, and
 * its viewport. Framework-free: `documentViewport` returns a plain object
 * a Next.js layout exports as `viewport` (Next writes that tag itself, so a
 * component can't), and `DocumentHead` renders the rest.
 */

/**
 * The bright fields a page's browser chrome can take [D248]: the solid
 * fields, each one color in both modes (fixed-mode surfaces, §1.4.2).
 */
export const themeFields = ['leaf', 'amber', 'clay', 'pink', 'royal', 'brick'] as const satisfies readonly FieldPreset[]
export type ThemeField = (typeof themeFields)[number]

/** Each bright field's ground, as roles.css paints it: the step of its scale, in its fixed mode. */
const fieldGrounds: Record<ThemeField, { scale: RadixScale; step: number }> = {
  leaf: { scale: 'green', step: 9 },
  amber: { scale: 'amber', step: 10 },
  clay: { scale: 'orange', step: 9 },
  pink: { scale: 'pink', step: 8 },
  royal: { scale: 'indigo', step: 8 },
  brick: { scale: 'red', step: 7 },
}

/** A bright field's color as a literal (a `theme-color` can't read a token): its ground, in sRGB. */
export function themeColor(field: ThemeField): string {
  const { scale, step } = fieldGrounds[field]
  const mode = presets[field].mode === 'always-dark' ? 'dark' : 'light'
  return emailScales[scale][mode][step - 1]
}

/** The page's viewport, as a Next.js `Viewport`. */
export interface DocumentViewport {
  width: 'device-width'
  initialScale: 1
  /** The browser's own chrome, with `theme`. */
  themeColor?: string
}

/**
 * The page's viewport, for a Next.js root layout's `viewport` export: as
 * wide as the device, at `initial-scale=1`, so a page that runs wider than
 * the screen (in large text, an app's own overflow) scrolls sideways rather
 * than zooming the whole page out, which would undo the reader's text size.
 * With `theme`, the browser's own chrome (Safari's toolbar, Chrome's address
 * bar on Android) takes that bright field's color.
 */
export function documentViewport(options: { theme?: ThemeField } = {}): DocumentViewport {
  const { theme } = options
  return { width: 'device-width', initialScale: 1, ...(theme ? { themeColor: themeColor(theme) } : {}) }
}

/** The viewport with no theme: `export { viewport } from '@fairgarden/design/utils/document'`. */
export const viewport: DocumentViewport = documentViewport()

/**
 * The document's own head tags, inside the root layout's `<head>`: the
 * `text-scale` meta, so text follows the reader's text size where the
 * browser passes it on (Apple devices follow theirs through the reset,
 * [D247]). Here rather than in a framework's metadata, which can stream
 * into `<body>` after the page is first laid out.
 */
export function DocumentHead(): React.ReactElement {
  return <meta name="text-scale" content="scale" />
}
