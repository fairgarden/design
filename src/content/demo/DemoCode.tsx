'use client'

import * as React from 'react'
import type { ContentProps } from '@fairgarden/docs/CodeHighlighter/types'
import { useCodeWindow } from '@fairgarden/docs/useCodeWindow'
import { useDemo } from '@fairgarden/docs/useDemo'

import { CodeBlockSection, useCodeBlockOptions } from '../code-block/CodeBlockSection'
import { useCopyToasts } from '../code-block/CodeBlockToasts'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import type { DemoOptions } from './DemoContent'

/*
 * Internal to Demo: the loaded side of the demo, in its own chunk. It calls
 * `useDemo(props)` and renders the embedded code section, as DemoContent
 * does, and reports what the frame around it draws (the selected variant's
 * component, its error, the variants and the `#slug` targets) to Demo, which
 * keeps the preview mounted from the first paint on.
 */

/** What the loaded side reports to Demo's frame. */
export interface DemoCodeState {
  component: React.ReactNode
  error: React.ReactNode
  variants: readonly string[]
  selectedVariant: string
  slugs: readonly string[]
  selectVariant: (value: string) => void
}

/** Props for DemoCode: the content props, the code section's options, and where to report. */
export type DemoCodeProps = ContentProps<DemoOptions> & {
  collapsible: boolean
  primary?: PrimaryScale
  secondary?: RadixScale
  className?: string
  onState: (state: DemoCodeState) => void
}

/** The loaded demo's code section, reporting the demo's state to its frame. */
export function DemoCode(props: DemoCodeProps) {
  const { collapsible, primary, secondary, className, onState, ...contentProps } = props
  const codeWindow = useCodeWindow<HTMLLabelElement>()
  const toasts = useCopyToasts()
  const demoResult = useDemo(contentProps, useCodeBlockOptions(collapsible, codeWindow, toasts))

  // A stable handle on the latest selectVariant, so reporting it never loops.
  const selectRef = React.useRef(demoResult.selectVariant)
  React.useLayoutEffect(() => {
    selectRef.current = demoResult.selectVariant
  })
  const selectVariant = React.useCallback((value: string) => selectRef.current(value), [])

  const { component, error, variants, selectedVariant, allFilesSlugs } = demoResult
  const slugs = React.useMemo(() => allFilesSlugs.map((file) => file.slug), [allFilesSlugs])
  React.useEffect(() => {
    onState({ component, error, variants, selectedVariant, slugs, selectVariant })
  }, [onState, component, error, variants, selectedVariant, slugs, selectVariant])

  return (
    <CodeBlockSection
      code={demoResult}
      codeWindow={codeWindow}
      collapsible={collapsible}
      toasts={toasts}
      embedded
      primary={primary}
      secondary={secondary}
      className={className}
    />
  )
}
