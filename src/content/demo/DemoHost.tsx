'use client'

import * as React from 'react'

/*
 * Internal to Demo: what a hosting DemoLoading hands the loaded demo it
 * renders inside it (the engine's `hostContent`). DemoLoading stays mounted
 * and draws the frame, the variant Select and the preview, so the preview
 * mounts once; DemoLazy covers its chunk with DemoLoading's code section,
 * and DemoContent then renders only the code section and reports what the
 * frame draws. No docs engine runtime here, so the loading path stays light.
 */

/** What the loaded demo reports to the DemoLoading hosting it. */
export interface DemoHostedState {
  component: React.ReactNode
  error: React.ReactNode
  variants: readonly string[]
  selectedVariant: string
  slugs: readonly string[]
  selectVariant: (value: string) => void
}

export interface DemoHost {
  /** Called by the hosted DemoContent with what the frame draws. */
  onState: (state: DemoHostedState) => void
  /** DemoLoading's code section, shown while the hosted chunk loads. */
  codeLoading: React.ReactNode
}

/** Set by a hosting DemoLoading around the content it renders. */
export const DemoHostContext = React.createContext<DemoHost | undefined>(undefined)
