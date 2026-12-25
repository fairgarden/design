/*
 * The email cascade: the custom-property part of a browser's cascade, run
 * on the chain of scope elements an email component sits in, so it can
 * inline the colors the same component resolves on the web.
 *
 * Email clients resolve no custom properties, so every `var(--role-*)` a
 * component's module reads has to be resolved before it is sent. The role
 * maps are intricate (keyed on ground, tone, scheme and mode, re-resolved on
 * each component root with its own scales [D148]), so they are not restated
 * here: scripts/build-email-rules.js transcribes the theme and roles layers
 * (utils/theme.css, utils/roles.css) into `rules`, and this module evaluates
 * them as the browser does, by layer, specificity and source order, with
 * inheritance and `var()` substitution, against the same attributes and
 * scale classes the web components write. The Radix values come from
 * utils/email/colors.ts, generated with colors.css.
 *
 * Only what the role maps use is supported: `:root` and attribute
 * selectors, `:not()` of those, the descendant combinator, and the dark
 * color-scheme media query (the generator stops on anything else).
 */
import type { RadixScale } from '../scales'
import { emailScales } from './colors'
import { fontStacks } from './fonts'
import { rules } from './rules'

/** The OS color scheme the cascade runs in, or print (always light, through the print remap). */
export type Mode = 'light' | 'dark' | 'print'

export interface CascadeAttribute {
  name: string
  /** `null`: presence only (`[data-ground]`). */
  value: string | null
  /** Inside `:not()`. */
  not: boolean
}

export interface CascadeCompound {
  /** `:root`: matches the chain's first element only. */
  root: boolean
  attrs: readonly CascadeAttribute[]
}

export interface CascadeSelector {
  /** Outermost first, joined by descendant combinators. */
  compounds: readonly CascadeCompound[]
  specificity: number
}

export interface CascadeRule {
  layer: 'theme' | 'roles' | 'print'
  /** `dark`: inside `@media only screen and (prefers-color-scheme: dark)`; `print`: inside `@media print`. */
  media: 'dark' | 'print' | null
  selectors: readonly CascadeSelector[]
  declarations: readonly (readonly [string, string])[]
}

/** The cascade layers (utils/layers.css) that can declare custom properties here, in order. */
const layerOrder = ['tokens', 'theme', 'roles', 'base', 'variants', 'compounds', 'scales', 'print'] as const

export type CascadeLayer = (typeof layerOrder)[number]

/** A component module's own declarations on an element, by layer (such as the solid Button's action alias). */
export type LayerDeclarations = Partial<Record<Exclude<CascadeLayer, 'theme' | 'roles' | 'scales' | 'print'>, Readonly<Record<string, string>>>>

/** One element of the chain: the html element, a Ground, a component root. */
export interface CascadeNode {
  /** The html element (`:root`). Only the chain's first node. */
  root?: boolean
  /** The scope attributes the element carries (`data-ground`, `data-tone`, `data-scheme`, `data-theme`). */
  attributes?: Readonly<Record<string, string | undefined>>
  /** Its scale classes (utils/scales.module.css, layer `scales`). */
  scales?: Readonly<{ primary?: RadixScale; secondary?: RadixScale; action?: RadixScale }>
  /** Its module's declarations. */
  declarations?: LayerDeclarations
}

interface Candidate {
  layer: number
  specificity: number
  order: number
  value: string
  /** The rule, for media and selector tests; absent for a node's own declarations. */
  rule?: CascadeRule
}

/** The rules' declarations, indexed by property, in source order. */
const byProperty = new Map<string, Candidate[]>()
rules.forEach((rule, order) => {
  for (const [property, value] of rule.declarations) {
    const list = byProperty.get(property) ?? []
    list.push({ layer: layerOrder.indexOf(rule.layer), specificity: 0, order, value, rule })
    byProperty.set(property, list)
  }
})

const themeLayer = layerOrder.indexOf('theme')
const scalesLayer = layerOrder.indexOf('scales')

/*
 * colors.css (layer theme), in its three blocks: light on `:root,
 * [data-theme="light"]`; dark on `[data-theme="dark"]`; dark on
 * `:root:not([data-theme="light"])` under the OS dark query.
 */
const lightOn: CascadeSelector[] = [
  { compounds: [{ root: true, attrs: [] }], specificity: 1 },
  { compounds: [{ root: false, attrs: [{ name: 'data-theme', value: 'light', not: false }] }], specificity: 1 },
]
const darkOn: CascadeSelector[] = [
  { compounds: [{ root: false, attrs: [{ name: 'data-theme', value: 'dark', not: false }] }], specificity: 1 },
]
const osDarkOn: CascadeSelector[] = [
  { compounds: [{ root: true, attrs: [{ name: 'data-theme', value: 'light', not: true }] }], specificity: 2 },
]
const colorBlocks: { mode: 'light' | 'dark'; media: 'dark' | null; selectors: CascadeSelector[]; order: number }[] = [
  { mode: 'light', media: null, selectors: lightOn, order: -3 },
  { mode: 'dark', media: null, selectors: darkOn, order: -2 },
  { mode: 'dark', media: 'dark', selectors: osDarkOn, order: -1 },
]

/** A colors.css property's value in one mode: `--olive9`, `--olive-contrast`, `--olive-hover`. */
function colorValue(property: string, mode: 'light' | 'dark'): string | undefined {
  const match = property.match(/^--([a-z]+?)(\d+|-contrast|-hover)$/)
  if (!match) return undefined
  const scale = emailScales[match[1] as RadixScale]
  if (!scale) return undefined
  if (match[2] === '-contrast') return scale.contrast[mode]
  if (match[2] === '-hover') return `var(--${match[1]}${scale.hover[mode]})`
  return scale[mode][Number(match[2]) - 1]
}

/** A scale class's declarations (utils/scales.module.css). */
function scaleValue(node: CascadeNode, property: string): string | undefined {
  const match = property.match(/^--(primary|secondary|action)(\d+|-contrast|-hover|-light-mark)$/)
  if (!match) return undefined
  const slot = match[1] as 'primary' | 'secondary' | 'action'
  const scale = node.scales?.[slot]
  if (scale == null) return undefined
  if (match[2] === '-light-mark') {
    if (slot === 'primary') return undefined
    return emailScales[scale].lightMark ? `var(--${slot}-contrast)` : 'initial'
  }
  return `var(--${scale}${match[2]})`
}

function matchesCompound(node: CascadeNode, compound: CascadeCompound): boolean {
  if (compound.root && !node.root) return false
  for (const attr of compound.attrs) {
    const value = node.attributes?.[attr.name]
    const present = value != null && (attr.value === null || value === attr.value)
    if (present === attr.not) return false
  }
  return true
}

function matchesAt(
  chain: readonly CascadeNode[],
  index: number,
  compounds: readonly CascadeCompound[],
  last: number
): boolean {
  if (!matchesCompound(chain[index], compounds[last])) return false
  if (last === 0) return true
  for (let ancestor = index - 1; ancestor >= 0; ancestor--) {
    if (matchesAt(chain, ancestor, compounds, last - 1)) return true
  }
  return false
}

/** The highest specificity among the selectors that match, or -1. */
function matchSpecificity(chain: readonly CascadeNode[], index: number, selectors: readonly CascadeSelector[]) {
  let best = -1
  for (const selector of selectors) {
    if (selector.specificity > best && matchesAt(chain, index, selector.compounds, selector.compounds.length - 1)) {
      best = selector.specificity
    }
  }
  return best
}

/** `var()` substitution: each reference replaced by `lookup`, or its fallback; `undefined` if one fails. */
function substitute(value: string, lookup: (name: string) => string | undefined): string | undefined {
  let output = ''
  let index = 0
  while (index < value.length) {
    const start = value.indexOf('var(', index)
    if (start < 0) {
      output += value.slice(index)
      break
    }
    output += value.slice(index, start)
    let depth = 0
    let comma = -1
    let end = start + 3
    for (; end < value.length; end++) {
      const char = value[end]
      if (char === '(') depth++
      else if (char === ')' && --depth === 0) break
      else if (char === ',' && depth === 1 && comma < 0) comma = end
    }
    const name = value.slice(start + 4, comma < 0 ? end : comma).trim()
    let resolved = lookup(name)
    if (resolved === undefined && comma >= 0) resolved = substitute(value.slice(comma + 1, end).trim(), lookup)
    if (resolved === undefined) return undefined
    output += resolved
    index = end + 1
  }
  return output.trim()
}

/**
 * The custom properties of the chain's last element, in one OS color
 * scheme (`mode` is what `prefers-color-scheme` reports; an element's own
 * `data-theme` still wins, as on the web), or in print, where the print
 * layer's remap (utils/print.css) applies over the light page. Returns `undefined` for a
 * property that is unset or invalid at computed-value time.
 */
export function createCascade(chain: readonly CascadeNode[], mode: Mode) {
  const memo = new Map<string, string | undefined>()
  const pending = new Set<string>()

  function declared(index: number, property: string): string | undefined {
    const node = chain[index]
    let winner: Candidate | undefined
    const consider = (candidate: Candidate) => {
      if (
        winner === undefined ||
        candidate.layer > winner.layer ||
        (candidate.layer === winner.layer &&
          (candidate.specificity > winner.specificity ||
            (candidate.specificity === winner.specificity && candidate.order >= winner.order)))
      ) {
        winner = candidate
      }
    }

    // The theme layer's color blocks (colors.css), then the transcribed rules.
    if (/^--[a-z]+?(\d+|-contrast|-hover)$/.test(property) && !/^--(primary|secondary|action|danger|success|highlight)/.test(property)) {
      for (const block of colorBlocks) {
        if (block.media === 'dark' && mode !== 'dark') continue
        const specificity = matchSpecificity(chain, index, block.selectors)
        const value = specificity < 0 ? undefined : colorValue(property, block.mode)
        if (value !== undefined) consider({ layer: themeLayer, specificity, order: block.order, value })
      }
    }
    for (const candidate of byProperty.get(property) ?? []) {
      const rule = candidate.rule!
      if (rule.media != null && rule.media !== mode) continue
      const specificity = matchSpecificity(chain, index, rule.selectors)
      if (specificity >= 0) consider({ ...candidate, specificity })
    }
    // Font tokens (tokens.css, layer tokens), on :root.
    if (node.root && property in fontStacks) {
      consider({ layer: 0, specificity: 1, order: 0, value: fontStacks[property as keyof typeof fontStacks] })
    }
    // The element's own module declarations, then its scale classes.
    for (const [layer, declarations] of Object.entries(node.declarations ?? {})) {
      const value = declarations?.[property]
      if (value !== undefined) {
        consider({ layer: layerOrder.indexOf(layer as CascadeLayer), specificity: Infinity, order: Infinity, value })
      }
    }
    const scale = scaleValue(node, property)
    if (scale !== undefined) consider({ layer: scalesLayer, specificity: Infinity, order: Infinity, value: scale })

    return winner?.value
  }

  function computed(index: number, property: string): string | undefined {
    const key = `${index} ${property}`
    if (memo.has(key)) return memo.get(key)
    if (pending.has(key)) return undefined // a cycle: invalid at computed-value time
    pending.add(key)
    const value = declared(index, property)
    let result: string | undefined
    if (value === undefined) {
      result = index > 0 ? computed(index - 1, property) : undefined
    } else if (value === 'initial') {
      result = undefined
    } else {
      result = substitute(value, (name) => computed(index, name))
    }
    pending.delete(key)
    memo.set(key, result)
    return result
  }

  return (property: string) => computed(chain.length - 1, property)
}
