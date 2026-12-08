'use client'

import * as React from 'react'
import type { ContentProps } from '@fairgarden/docs/CodeHighlighter/types'
import { useCodeWindow } from '@fairgarden/docs/useCodeWindow'
import { useDemo } from '@fairgarden/docs/useDemo'

import { isOn } from '../code-block/CodeBlockFrame'
import { CodeBlockSection, useCodeBlockOptions } from '../code-block/CodeBlockSection'
import { useCopyToasts } from '../code-block/CodeBlockToasts'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import type { DemoOptions } from './DemoFrame'
import styles from './demo.module.css'

/*
 * Demo: a live component above its source. This is the `@fairgarden/docs`
 * DemoContent component, built as fg-docs' DemoContent: pass it to
 * `createDemoFactory({ DemoContent, DemoContentFrame: DemoFrame })` or
 * `createDemoWithVariantsFactory`. It calls `useDemo(props)` and renders
 * the Code Block's code section, embedded in the frame (DemoFrame), which
 * renders the live component above it. The engine owns the variant, file
 * and transform state, the swap, the hash deep links, the stored
 * preferences and copy.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: demo.module.css. The CVA function `demo` is DemoFrame's.
 * - Axes: `primary`, `secondary`, passed to the code section.
 * - Color fallback: inherits the frame's scales.
 * - States: static. The file tabs, the actions and the window render the
 *   engine's state; after a variant change the code swaps after
 *   --fgd-duration-swap (instant under --motionNotOK).
 * - Parts: target (a hidden `#slug` scroll target, at the frame's top),
 *   code (the embedded code section's root).
 * - Scope: none. Container: none; inherits its context.
 */
export { demo, type DemoOptions } from './DemoFrame'

/** Props for DemoContent: the content props the demo factories hand over, plus the scales. */
export type DemoContentProps = ContentProps<DemoOptions> & {
  /** Primary scale: labels, syntax inks, focus ring. Never defaulted: omitted, the code inherits the frame's [D133]. */
  primary?: PrimaryScale
  /** Secondary scale: keywords, highlight accent, the selected file tab. Never defaulted: omitted, the code inherits the frame's. */
  secondary?: RadixScale
}

/**
 * A demo's loaded code, beneath the live component in its frame: the
 * embedded code with the file tabs, the actions (copy, copy link, view
 * source, TS | JS) and, with `collapse`, the window. Every file's `#slug`
 * has a hidden scroll target at the frame's top.
 */
export function DemoContent(props: DemoContentProps) {
  const { primary, secondary, ...contentProps } = props
  const collapsible = isOn(contentProps.collapse)
  const codeWindow = useCodeWindow<HTMLLabelElement>()
  const toasts = useCopyToasts()
  const demoResult = useDemo(contentProps, useCodeBlockOptions(collapsible, codeWindow, toasts))

  return (
    <React.Fragment>
      {demoResult.allFilesSlugs.map((file) => (
        <span key={file.slug} id={file.slug} className={styles.target} />
      ))}
      <CodeBlockSection
        code={demoResult}
        codeWindow={codeWindow}
        collapsible={collapsible}
        toasts={toasts}
        embedded
        primary={primary}
        secondary={secondary}
        className={styles.code}
      />
    </React.Fragment>
  )
}
