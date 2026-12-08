'use client'

import * as React from 'react'
import type { ContentLoadingProps } from '@fairgarden/docs/CodeHighlighter/types'

import { isOn } from '../code-block/CodeBlockFrame'
import { CodeBlockSectionLoading, fallbackSlugs } from '../code-block/CodeBlockLoading'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import type { DemoOptions } from './DemoFrame'
import styles from './demo.module.css'

/*
 * Demo's loading state, for the demo factories' `DemoContentLoading` (as
 * fg-docs' CollapsibleDemoContentLoading): the engine's precomputed fallback
 * in the embedded code section, in the loaded code's geometry, so the
 * server HTML carries the code, nothing shifts at the swap, and the `#slug`
 * scroll targets exist before the content loads. Like CodeBlockLoading, it
 * calls only the engine's `useCodeFallback`; nothing from `useDemo`. The
 * tabs and actions render disabled until the content swaps in. The live
 * component is not its to render: the frame (DemoFrame) does, above it.
 */

/** Props for DemoLoading: what the demo factories hand `DemoContentLoading`, plus the scales. */
export type DemoLoadingProps = ContentLoadingProps<DemoOptions> & {
  /** Primary scale, as DemoContent's. Never defaulted: omitted, the code inherits the frame's [D133]. */
  primary?: PrimaryScale
  /** Secondary scale, as DemoContent's. Never defaulted: omitted, the code inherits the frame's. */
  secondary?: RadixScale
}

/**
 * The loading state of a demo's code: its precomputed code beneath the live
 * component in the frame, with the controls disabled until the content loads.
 */
export function DemoLoading(props: DemoLoadingProps) {
  const { primary, secondary, ...fallback } = props

  return (
    <React.Fragment>
      {fallbackSlugs(fallback, fallback.fileNames ?? []).map((slug) => (
        <span key={slug} id={slug} className={styles.target} />
      ))}
      <CodeBlockSectionLoading
        fallback={fallback}
        collapsible={isOn(fallback.collapse)}
        embedded
        primary={primary}
        secondary={secondary}
        className={styles.code}
      />
    </React.Fragment>
  )
}
