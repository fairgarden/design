/*
 * The four families in email (§1.5.5) [D159]: the same Fontsource files the
 * web imports (utils/fonts.ts), declared with @font-face at absolute URLs,
 * and the same stacks as the type-family tokens (tokens.css), whose Open
 * Props fallbacks are spelled out. The metric-matched fallback faces
 * (font-fallbacks.css) are left out: a client that loads @font-face loads
 * the webfont, and one that doesn't (Gmail, Outlook on Windows) reads the
 * system faces in the stack.
 *
 * Outlook on Windows falls back to Times New Roman when a stack opens with a
 * font it doesn't have; each face names the stack's first Windows font as
 * its `mso-font-alt`.
 */
import * as React from 'react'

/** The `--fgd-font-*` stacks (tokens.css) with Open Props' fallbacks written out. */
export const fontStacks = {
  '--fgd-font-display':
    "'Fraunces Variable', 'Source Serif 4 Variable', 'Iowan Old Style', 'Palatino Linotype', 'URW Palladio L', P052, serif",
  '--fgd-font-text': "'Source Serif 4 Variable', Charter, 'Bitstream Charter', 'Sitka Text', Cambria, serif",
  '--fgd-font-ui': "'Figtree Variable', Avenir, Montserrat, Corbel, 'URW Gothic', source-sans-pro, sans-serif",
  '--fgd-font-mono':
    "'IBM Plex Mono', 'Dank Mono', 'Operator Mono', Inconsolata, 'Fira Mono', ui-monospace, 'SF Mono', Monaco, 'Droid Sans Mono', 'Source Code Pro', 'Cascadia Code', Menlo, Consolas, 'DejaVu Sans Mono', monospace",
} as const

export type FontToken = keyof typeof fontStacks

/** Where the font files are fetched from by default: jsDelivr's mirror of npm, which serves each package's own files. */
export const DEFAULT_FONT_ORIGIN = 'https://cdn.jsdelivr.net/npm'

/** Fontsource's `latin` and `latin-ext` unicode ranges, the same in every family. */
const unicodeRanges = {
  latin:
    'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
  'latin-ext':
    'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF',
} as const

export type FontSubset = keyof typeof unicodeRanges

/** A unicode-range's code points, as `[first, last]` pairs. */
function codePoints(range: string): [number, number][] {
  return range.split(', ').map((part) => {
    const [first, last = first] = part.slice(2).split('-')
    return [parseInt(first, 16), parseInt(last, 16)]
  })
}

const latin = codePoints(unicodeRanges.latin)
const latinExt = codePoints(unicodeRanges['latin-ext'])
const within = (code: number, ranges: [number, number][]) => ranges.some(([first, last]) => code >= first && code <= last)

/** Whether `text` has a character only the `latin-ext` files draw (ő, ł, ș, ğ …). */
function extended(text: string): boolean {
  for (const char of text) {
    const code = char.codePointAt(0)!
    if (within(code, latinExt) && !within(code, latin)) return true
  }
  return false
}

/** Whether a string in `node`, its text or a string prop (alt, title, aria-label), needs `latin-ext`. */
function needsExtended(node: unknown): boolean {
  if (typeof node === 'string') return extended(node)
  if (Array.isArray(node)) return node.some(needsExtended)
  if (React.isValidElement<Record<string, unknown>>(node)) return Object.values(node.props).some(needsExtended)
  return false
}

/**
 * The subsets an expanded email tree needs: `latin` always, and `latin-ext`
 * only when its text has a character outside `latin`. An email in English
 * leaves out the nine `latin-ext` faces, about 5 KB of head.
 */
export function fontSubsets(node: React.ReactNode): FontSubset[] {
  return needsExtended(node) ? ['latin', 'latin-ext'] : ['latin']
}

interface FaceSet {
  family: string
  /** The npm package and the version the package depends on (package.json). */
  pkg: string
  /** The file's name between the subset and the style: `wght`, `full`, `opsz` or a weight. */
  axes: readonly string[]
  weight: (axis: string) => string
  styles: readonly ('normal' | 'italic')[]
  msoFontAlt: string
}

/** What utils/fonts.ts imports, family by family. */
const faceSets: readonly FaceSet[] = [
  {
    family: 'Fraunces Variable',
    pkg: '@fontsource-variable/fraunces@5.3.0',
    axes: ['full'],
    weight: () => '100 900',
    styles: ['normal', 'italic'],
    msoFontAlt: 'Palatino Linotype',
  },
  {
    family: 'Source Serif 4 Variable',
    pkg: '@fontsource-variable/source-serif-4@5.3.1',
    axes: ['opsz'],
    weight: () => '200 900',
    styles: ['normal', 'italic'],
    msoFontAlt: 'Cambria',
  },
  {
    family: 'Figtree Variable',
    pkg: '@fontsource-variable/figtree@5.3.0',
    axes: ['wght'],
    weight: () => '300 900',
    styles: ['normal', 'italic'],
    msoFontAlt: 'Corbel',
  },
  {
    family: 'IBM Plex Mono',
    pkg: '@fontsource/ibm-plex-mono@5.3.0',
    axes: ['400', '500', '700'],
    weight: (axis) => axis,
    styles: ['normal'],
    msoFontAlt: 'Consolas',
  },
]

/** The package versions the faces are fetched at; a docs test keeps them equal to package.json's. */
export const fontPackages: readonly string[] = faceSets.map((set) => set.pkg)

/**
 * The @font-face rules for the four families in `subsets`, fetched from
 * `origin` (an npm mirror laid out as
 * `<origin>/<package>@<version>/files/<file>`, such as a copy of each
 * package's `files/` on your own host). Each face is written as briefly as
 * it loads: `latin` with no unicode-range, so it draws every character the
 * `latin-ext` face after it doesn't (a browser tries the faces of one style
 * from the last); and a variable file as `woff2` only, which every client
 * that takes WOFF2 loads, variable or not.
 */
export function fontFaceCss(
  origin: string = DEFAULT_FONT_ORIGIN,
  subsets: readonly FontSubset[] = ['latin', 'latin-ext']
): string {
  const base = origin.replace(/\/+$/, '')
  const rules: string[] = []
  for (const set of faceSets) {
    const name = set.pkg.slice(set.pkg.indexOf('/') + 1, set.pkg.lastIndexOf('@'))
    for (const axis of set.axes) {
      for (const style of set.styles) {
        // `latin` first, whatever the order of `subsets`: the `latin-ext` face after it takes its own characters.
        for (const subset of (['latin', 'latin-ext'] as const).filter((name) => subsets.includes(name))) {
          const range = subset === 'latin' ? '' : `;unicode-range:${unicodeRanges[subset]}`
          const src = `url(${base}/${set.pkg}/files/${name}-${subset}-${axis}-${style}.woff2) format('woff2')`
          rules.push(
            `@font-face{font-family:'${set.family}';font-style:${style};font-weight:${set.weight(axis)};` +
              `font-display:swap;mso-font-alt:'${set.msoFontAlt}';src:${src}${range}}`
          )
        }
      }
    }
  }
  return rules.join('\n')
}
