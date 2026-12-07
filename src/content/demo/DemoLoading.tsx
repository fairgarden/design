'use client'

import * as React from 'react'
import { useCodeFallback } from '@fairgarden/docs/CodeHighlighter'
import type { ContentLoadingProps } from '@fairgarden/docs/CodeHighlighter/types'
import { useScrollAnchor } from '@fairgarden/docs/useScrollAnchor'

import { isOn, SWAP_ANCHOR_MS, variantItems } from '../code-block/CodeBlockFrame'
import { CodeBlockSectionLoading, fallbackSlugs } from '../code-block/CodeBlockLoading'
import { Select } from '../../forms/select'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import type { DemoOptions } from './DemoContent'
import { demo } from './DemoFrame'
import { DemoHostContext, type DemoHostedState } from './DemoHost'
import styles from './demo.module.css'

/*
 * Demo's loading state, for the demo factories' `DemoContentLoading` (as
 * fg-docs' CollapsibleDemoContentLoading): the live component at once, and
 * the engine's precomputed fallback in the embedded code section, in the
 * loaded demo's frame and geometry, so the server HTML carries the code,
 * nothing shifts at the swap, and the `#slug` scroll targets exist before
 * the content loads. It calls only the engine's `useCodeFallback`; nothing
 * from `useDemo`. The variant Select, tabs and actions render disabled until
 * the content loads.
 *
 * With the engine's `hostContent` (the demo factories' default), it stays
 * mounted and renders the loaded demo inside it, in place of its code
 * section: the frame, the variant Select and the preview render once, so the
 * preview keeps its state, while DemoContent still loads in its own chunk
 * (DemoLazy) and renders only the code section, reporting what the frame
 * draws. Without it, the loaded demo replaces this one.
 */

/** What DemoLoading passes `renderPreview` and a `className` function: whether the demo is still loading. */
export interface DemoLoadingState {
  loading: boolean
}

/** Props for DemoLoading: what the demo factories hand `DemoContentLoading`, plus the preview hook and scales. */
export type DemoLoadingProps = ContentLoadingProps<DemoOptions> & {
  /**
   * As DemoContent's `renderPreview`, called with the component to show and
   * whether the demo is still loading. A preview that must mount only once
   * (an iframe) renders a stand-in the same size while `loading`: hosting,
   * DemoLoading stays mounted, so the preview then mounts once, when the demo
   * loads; otherwise the swap replaces this tree.
   */
  renderPreview?: (component: React.ReactNode, state: DemoLoadingState) => React.ReactNode
  primary?: PrimaryScale
  secondary?: RadixScale
  /** The root's classes, or a function of the state that returns them. */
  className?: string | ((state: DemoLoadingState) => string | undefined)
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((item, index) => item === b[index])

/** Whether a report changes nothing the frame draws (the lists by content, so a report never loops). */
function sameState(a: DemoHostedState | null, b: DemoHostedState) {
  return (
    a !== null &&
    a.component === b.component &&
    a.error === b.error &&
    sameList(a.variants, b.variants) &&
    a.selectedVariant === b.selectedVariant &&
    sameList(a.slugs, b.slugs) &&
    a.selectVariant === b.selectVariant
  )
}

/**
 * The loading state of a demo: the component above its precomputed code,
 * with the controls disabled until the content loads. Hosting the content
 * (the engine's `hostContent`), it stays mounted and the content's code
 * section takes the place of its own.
 */
export function DemoLoading(props: DemoLoadingProps) {
  const { renderPreview, primary, secondary, className, ...fallback } = props
  const scope = useScopeAttributes()
  // The loaded demo, once the engine hands it over (with `hostContent`).
  const { content } = useCodeFallback(fallback)

  // What the hosted DemoContent reports the frame draws, once it loads.
  const [reported, setReported] = React.useState<DemoHostedState | null>(null)
  const onState = React.useCallback(
    (next: DemoHostedState) => setReported((prev) => (sameState(prev, next) ? prev : next)),
    []
  )
  const loaded = content == null ? null : reported
  const state: DemoLoadingState = { loading: loaded === null }

  // Variant swaps anchor on the whole demo (the preview and code both
  // reflow), held at the variant bar, as in the source.
  const { containerRef: variantAnchorRef, anchorScroll: anchorVariantScroll } =
    useScrollAnchor<HTMLDivElement>()
  const barRef = React.useRef<HTMLDivElement | null>(null)

  const variantNames = React.useMemo(
    () => loaded?.variants ?? Object.keys(fallback.components ?? {}),
    [loaded?.variants, fallback.components]
  )
  const items = React.useMemo(() => variantItems(variantNames), [variantNames])
  const selected = loaded?.selectedVariant ?? fallback.initialVariant ?? items[0]?.value
  const component = loaded ? loaded.component : fallback.component
  const slugs = loaded?.slugs ?? fallbackSlugs(fallback, fallback.fileNames ?? [])

  const codeLoading = (
    <CodeBlockSectionLoading
      fallback={fallback}
      collapsible={isOn(fallback.collapse)}
      embedded
      primary={primary}
      secondary={secondary}
      className={styles.code}
    />
  )
  const host = React.useMemo(() => ({ onState, codeLoading }), [onState, codeLoading])

  return (
    <div
      {...scope}
      className={demo({
        primary,
        secondary,
        className: typeof className === 'function' ? className(state) : className,
      })}
    >
      {slugs.map((slug) => (
        <span key={slug} id={slug} className={styles.target} />
      ))}
      <div ref={variantAnchorRef} className={styles.frame}>
        {items.length > 1 ? (
          <div ref={barRef} className={styles.bar}>
            <Select
              aria-label="Variant"
              items={items}
              value={selected}
              disabled={!loaded}
              onValueChange={(value) => {
                if (value == null || !loaded) return
                if (barRef.current) anchorVariantScroll(barRef.current, SWAP_ANCHOR_MS)
                loaded.selectVariant(value)
              }}
              primary={primary}
              secondary={secondary}
              className={styles.variantSelect}
            />
          </div>
        ) : null}
        <div className={styles.stage}>
          {loaded?.error ? (
            <div role="alert" className={styles.error}>
              {loaded.error}
            </div>
          ) : null}
          <div className={styles.preview}>
            {renderPreview ? renderPreview(component, state) : component}
          </div>
        </div>
        {content == null ? (
          codeLoading
        ) : (
          <DemoHostContext.Provider value={host}>{content}</DemoHostContext.Provider>
        )}
      </div>
    </div>
  )
}
