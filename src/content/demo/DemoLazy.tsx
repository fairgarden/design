'use client'

import * as React from 'react'
import { LazyContent } from '@fairgarden/docs/CoordinatedLazy'

import type { DemoContentProps } from './DemoContent'
import { DemoHostContext } from './DemoHost'

/**
 * Demo, code-split: the demo factories' `DemoContent` that loads
 * DemoContent (`useDemo`, the code section, the Select) in its own chunk,
 * as fg-docs' DemoContentLazy. Pair it with `DemoContentLoading:
 * DemoLoading`, which shows while the chunk loads. Props, `renderPreview`
 * included, pass through to DemoContent. Inside a DemoLoading that hosts it
 * (the engine's `hostContent`), only that DemoLoading's code section covers
 * the chunk, beside the preview it keeps mounted.
 */
export function DemoLazy(props: DemoContentProps) {
  const host = React.useContext(DemoHostContext)
  return (
    <LazyContent<DemoContentProps>
      content={() => import('./DemoContent').then((mod) => ({ default: mod.DemoContent }))}
      props={props}
      fallback={host?.codeLoading}
    />
  )
}
