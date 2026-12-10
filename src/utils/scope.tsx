'use client'

import { createContext, useContext } from 'react'

import { rootScope, toScopeAttributes, type ScopeAttributes, type ScopeValue } from './presets'

// The presets and scope values are plain data in ./presets (no React), so
// the email components can read them on any server; re-exported here.
export {
  pastelPresets,
  pageGroundPresets,
  fieldPresets,
  presets,
  presetDefaults,
  companionFields,
  companionField,
  isPageGroundPreset,
  isBandPreset,
  isPastelPreset,
  isFieldPreset,
  rootScope,
  overlayScope,
  toScopeAttributes,
  resolveScheme,
  type PastelPreset,
  type PageGroundPreset,
  type FieldPreset,
  type BandPreset,
  type GroundPreset,
  type GroundKind,
  type Tone,
  type Scheme,
  type ModeClass,
  type PresetFamily,
  type PresetDefinition,
  type PresetDefaults,
  type ScopeValue,
  type ScopeAttributes,
} from './presets'

/**
 * The nearest ground scope, provided by Ground. React context also reaches
 * portaled overlays, which is why every root writes the attributes itself.
 */
export const GroundContext = createContext<ScopeValue>(rootScope)
GroundContext.displayName = 'GroundContext'

/** The scope a component root belongs to; the `paper` band without a Ground. */
export function useScope(): ScopeValue {
  return useContext(GroundContext)
}

/**
 * Spread onto every component root so `roles.css` re-resolves the `--role-*`
 * aliases with that root's own `--primary*` / `--secondary*` [D148].
 */
export function useScopeAttributes(): ScopeAttributes {
  return toScopeAttributes(useContext(GroundContext))
}
