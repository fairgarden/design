/*
 * Ground scopes in email (§1.11.5) [D148, D178]. On the web a Ground writes
 * its scope attributes and scale classes and the role maps re-resolve below
 * it; every component root writes them again with its own scales. Here an
 * EmailScope carries the chain of those elements (cascade.ts), so a
 * component resolves its roles exactly where it sits: the html element, the
 * email's page ground, any nested Ground, and its own root.
 *
 * Email components can't read React context (in a React Server Components
 * environment, a Next.js route handler for one, there is none), so Email
 * hands each one its scope as it expands the tree (expand.tsx).
 */
import { langTag, localeTag, scriptOf, type Direction } from '../direction'
import type { PrimaryScale, RadixScale } from '../scales'
import {
  presetDefaults,
  presets,
  resolveScheme,
  rootScope,
  toScopeAttributes,
  type GroundKind,
  type GroundPreset,
  type ScopeValue,
} from '../presets'
import { createCascade, type CascadeNode, type LayerDeclarations } from './cascade'
import { StyleRegistry } from './styles'
import { EMAIL_WIDTH } from './tokens'

/**
 * `auto`: the email follows the reader's color scheme where the client lets
 * it (the dark map under the OS dark query), as the web follows the OS.
 * `light`: the light map only.
 */
export type Appearance = 'auto' | 'light'

/**
 * How the email prints. `mono` (default): as the web prints (utils/print.css),
 * black inks and edges on white, for a black-and-white printer, a letter or
 * the reader's own printer. `color`: the light-mode colors, grounds and
 * fills included, for a color printer. The email carries the print rules
 * of its mode only: render it again to print in the other.
 */
export type PrintMode = 'mono' | 'color'

export interface EmailScope {
  /** The elements down to this scope's: html, then each Ground. */
  chain: readonly CascadeNode[]
  /** The scope, as GroundContext carries it on the web. */
  value: ScopeValue
  /** Where the email's components add their rules. */
  styles: StyleRegistry
  appearance: Appearance
  /** The column's width, in px. */
  width: number
  /** The language of the nearest `lang`, the email's or an element's: its numbers are written in it, and its script sets the type (type.ts). */
  lang?: string
  /** The direction of the nearest `dir`, the email's or an element's. Styles are written left to right whatever it is (mirror.ts); only a drawing reads it. */
  dir: Direction
}

/** The html element's scope, before the page ground: the `paper` root. */
export function rootEmailScope(
  options: { appearance?: Appearance; width?: number; print?: PrintMode; lang?: string; dir?: Direction } = {}
): EmailScope {
  const dir = options.dir ?? 'ltr'
  return {
    chain: [{ root: true }],
    value: rootScope,
    styles: new StyleRegistry(options.print, dir === 'rtl'),
    appearance: options.appearance ?? 'auto',
    width: options.width ?? EMAIL_WIDTH,
    lang: options.lang,
    dir,
  }
}

/** The locale an email's numbers and dates are written in there: that of its `lang`. */
export const localeOf = (scope: EmailScope): string => localeTag(scope.lang ?? 'en')

/**
 * `scope` inside an element with a `dir` or a `lang` of its own: styles and
 * drawings run that way, and type and numbers are that language's. The chain
 * is the same one, which is what a component's parts find it by (Card,
 * IndexRows, Profile, Quote, and the items SpecGrid, SpecList and StatBlock
 * collect).
 */
export function turnedScope(scope: EmailScope, element: { dir?: unknown; lang?: unknown }): EmailScope {
  const dir = element.dir === 'ltr' || element.dir === 'rtl' ? element.dir : scope.dir
  const lang = typeof element.lang === 'string' && element.lang !== '' ? langTag(element.lang) : scope.lang
  if (dir === scope.dir && lang === scope.lang) return scope
  return { ...scope, dir, lang, styles: scope.styles.turned(dir === 'rtl') }
}

/**
 * The scope a component collects its items in: its own, on a chain of its
 * own, so an item can tell it is being collected (by the chain, which a
 * change of direction keeps) and what is outside the component can't.
 */
export function collectingScope(scope: EmailScope): EmailScope {
  return { ...scope, chain: [...scope.chain] }
}

/**
 * The `dir` and `lang` an item says for itself where its component lays it
 * out: those of the scope it was `written` in that aren't the component's,
 * since the element that said them is left behind when it is collected.
 */
export function ownAttributes(written: EmailScope, scope: EmailScope): { dir?: Direction; lang?: string } {
  return {
    ...(written.dir === scope.dir ? null : { dir: written.dir }),
    ...(written.lang === scope.lang ? null : { lang: written.lang }),
  }
}

/** Whether an item was written in another direction or language than its component's (`ownAttributes`). */
export function writtenElsewhere(written: EmailScope, scope: EmailScope): boolean {
  return written.dir !== scope.dir || written.lang !== scope.lang
}

export interface GroundScopeOptions {
  preset?: GroundPreset
  kind?: GroundKind
  framed?: boolean
  primary?: PrimaryScale
  secondary?: RadixScale
  action?: RadixScale
}

/**
 * A Ground nested in `parent`, as Ground.tsx builds it: its tone and scheme,
 * the data-theme a fixed-mode scope or a light island writes, the preset's
 * scales or the overrides, and the container edge its kind publishes
 * (ground.module.css). Returns the nested scope and whether it is an island.
 */
export function groundEmailScope(parent: EmailScope, options: GroundScopeOptions): { scope: EmailScope; island: boolean } {
  const preset = options.preset ?? 'paper'
  const kind = options.kind ?? 'band'
  const { tone, mode } = presets[preset]
  const scheme = resolveScheme(preset, parent.value)
  const island = mode === 'follows' && scheme === 'light'
  const defaults = presetDefaults[preset]
  const primary = options.primary ?? defaults.primary
  const action = options.action ?? (defaults.action === 'ink' ? primary : defaults.action)
  const theme = mode === 'always-dark' ? 'dark' : mode === 'always-light' || island ? 'light' : undefined

  const edge = { band: 'var(--role-rule)', field: 'var(--primary12)', face: 'var(--primary10)' }[kind]
  const node: CascadeNode = {
    attributes: { 'data-ground': preset, 'data-tone': tone, 'data-scheme': scheme, 'data-theme': theme },
    scales: { primary, secondary: options.secondary ?? defaults.secondary, action },
    declarations: {
      base: { '--role-edge': edge },
      ...(island ? { variants: { '--role-edge': 'var(--primary12)' } } : null),
    },
  }
  return {
    scope: { ...parent, chain: [...parent.chain, node], value: { ground: preset, tone, scheme, kind } },
    island,
  }
}

/** A component root in `scope`: its scope attributes, its own scales and its module's declarations. */
export function componentNode(
  scope: EmailScope,
  options: {
    primary?: PrimaryScale | null
    secondary?: RadixScale | null
    action?: RadixScale | null
    declarations?: LayerDeclarations
  } = {}
): CascadeNode {
  return {
    attributes: { ...toScopeAttributes(scope.value) },
    scales: {
      primary: options.primary ?? undefined,
      secondary: options.secondary ?? undefined,
      action: options.action ?? undefined,
    },
    declarations: options.declarations,
  }
}

/**
 * Reads one custom property, resolved; throws if it doesn't resolve, which
 * is a bug in the component. `mode` says which cascade it reads, so a type
 * role can take its print sizes, and `script` what the scope's language is
 * written in, which a role's leading and slant follow (type.ts).
 */
export type Read = ((property: string) => string) & { mode: 'light' | 'dark' | 'print'; script?: string }

/**
 * The resolved custom properties at `node` (or at the scope's own element),
 * in each mode: `light` and `dark` on screen, and `print`. With
 * `appearance: 'light'`, `dark` reads the light values, so nothing is
 * written for dark mode. `print` is the print remap (utils/print.css: black
 * inks and edges, white grounds, the print sizes); the registry derives the
 * color print from it and `light`.
 */
export function resolve(scope: EmailScope, node?: CascadeNode): { light: Read; dark: Read; print: Read } {
  const chain = node ? [...scope.chain, node] : scope.chain
  const script = scope.lang != null ? scriptOf(scope.lang) : undefined
  const reader = (mode: 'light' | 'dark' | 'print'): Read => {
    const cascade = createCascade(chain, mode)
    const read = (property: string) => {
      const value = cascade(property)
      if (value === undefined) throw new Error(`@fairgarden/design email: ${property} does not resolve in this scope`)
      return value
    }
    return Object.assign(read, { mode, script })
  }
  const light = reader('light')
  return { light, dark: scope.appearance === 'light' ? light : reader('dark'), print: reader('print') }
}
