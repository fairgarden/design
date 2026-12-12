'use client'

import * as React from 'react'

/*
 * The search dialog's platform-aware shortcut hint. Private to the module:
 * not exported from its index.
 */

/** The hint's visible text and its `aria-keyshortcuts` value. */
export type ShortcutLabel = {
  /** "⌘K" on Apple platforms, the Control key's words and "K" elsewhere. */
  label: string
  /** "Meta+K" or "Control+K". */
  aria: string
}


type NavigatorWithUAData = Navigator & { userAgentData?: { platform?: string } }

function isApplePlatform(): boolean {
  const nav = navigator as NavigatorWithUAData
  const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent
  return /mac|iphone|ipad|ipod/i.test(platform)
}

// The platform never changes while the page is open.
const subscribe = () => () => {}

/**
 * The ⌘K / Ctrl K hint. `null` on the server and during hydration, so the
 * server markup never names the wrong platform; the client fills it in.
 */
export function useShortcutLabel(controlLabel: string | undefined): ShortcutLabel | null {
  const apple = React.useSyncExternalStore<boolean | null>(subscribe, isApplePlatform, () => null)
  if (apple === null) return null
  return apple
    ? // eslint-disable-next-line design/no-baked-text -- the keys themselves, the same on every Apple keyboard
      { label: '⌘K', aria: 'Meta+K' }
    : { label: `${controlLabel ?? ''} K`.trim(), aria: 'Control+K' }
}
