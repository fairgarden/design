'use client'

import * as React from 'react'
import type { ContentLoadingProps, ContentProps } from '@fairgarden/docs/CodeHighlighter/types'
import {
  CoordinatedContentContext,
  CoordinatedFallbackContext,
  LazyContent,
} from '@fairgarden/docs/CoordinatedLazy'
import { useScrollAnchor } from '@fairgarden/docs/useScrollAnchor'

import { isOn, SWAP_ANCHOR_MS, variantItems } from '../code-block/CodeBlockFrame'
import { CodeBlockSectionLoading, fallbackSlugs } from '../code-block/CodeBlockLoading'
import { Select } from '../../forms/select'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import type { DemoCodeProps, DemoCodeState } from './DemoCode'
import type { DemoContentProps, DemoOptions } from './DemoContent'
import { demo } from './DemoFrame'
import styles from './demo.module.css'

/*
 * Demo: DemoContent and DemoLoading in one component, for the demo
 * factories' `DemoContent` and `DemoContentLoading` both. The engine renders
 * its loading state and its content in the same place, so one component
 * given as both stays mounted at the swap: the frame, the variant Select
 * and the live preview render once, from the first paint on, and only the
 * code section beneath changes, from the engine's precomputed fallback to
 * the loaded code (DemoCode, in its own chunk). A preview keeps its state,
 * and mounts once. With an engine that replaces its loading tree, Demo
 * behaves as DemoLoading and then DemoLazy did.
 *
 * Markup, parts and states are DemoContent's and DemoLoading's: the
 * controls render disabled until the code section loads.
 */

/** Props for Demo: the engine's loading or content props, the preview hook and scales. */
export type DemoProps = (ContentLoadingProps<DemoOptions> | ContentProps<DemoOptions>) & {
  /**
   * As DemoContent's `renderPreview`, called with the component to show and
   * whether the demo has loaded. A preview that must mount only once (an
   * iframe) can render a stand-in the same size until `loading` is false.
   */
  renderPreview?: (component: React.ReactNode, state: DemoState) => React.ReactNode
  primary?: PrimaryScale
  secondary?: RadixScale
  /** The root's classes, or a function of the state that returns them. */
  className?: string | ((state: DemoState) => string | undefined)
}

/** What Demo passes `renderPreview` and a `className` function: whether its code is still loading. */
export interface DemoState {
  loading: boolean
}

type LoadingProps = ContentLoadingProps<DemoOptions>

function sameState(a: DemoCodeState | null, b: DemoCodeState) {
  return (
    a !== null &&
    a.component === b.component &&
    a.error === b.error &&
    a.variants === b.variants &&
    a.selectedVariant === b.selectedVariant &&
    a.slugs === b.slugs &&
    a.selectVariant === b.selectVariant
  )
}

const loadCode = () => import('./DemoCode').then((mod) => ({ default: mod.DemoCode }))
const loadContent = () => import('./DemoContent').then((mod) => ({ default: mod.DemoContent }))

/** Set around the engine's loading state when Demo shows it in its place, so the Demo in it renders as loading. */
const StandInContext = React.createContext(false)

/**
 * A demo: the live component on the page ground, with a Select of the
 * variants in its top-start corner (two or more), above the embedded code.
 * Give it as both the loading state and the content: it stays mounted when
 * the content loads.
 */
export function Demo(props: DemoProps) {
  // Loading: the engine provides a fallback context only to its loading
  // state, and DemoReplaced marks the loading state it shows in its place.
  const loading =
    React.useContext(StandInContext) || React.useContext(CoordinatedFallbackContext) !== undefined
  // Mounted on the content side without having been the loading state: an
  // engine that replaces its loading tree at the swap, or one that skipped it.
  const [replaced] = React.useState(() => !loading)
  return replaced ? <DemoReplaced {...props} /> : <DemoShell {...props} loading={loading} />
}

/**
 * Demo mounted already loaded: as DemoLazy, the loaded DemoContent in its
 * own chunk, and until it loads the engine's loading state in its place
 * (whose loading props only the engine can read).
 */
function DemoReplaced(props: DemoProps) {
  const { renderPreview, className, ...rest } = props
  const passedFallback = React.useContext(CoordinatedContentContext).fallback
  const state: DemoState = { loading: false }
  return (
    <LazyContent<DemoContentProps>
      content={loadContent}
      props={{
        ...(rest as ContentProps<DemoOptions>),
        className: typeof className === 'function' ? className(state) : className,
        renderPreview: renderPreview ? (component) => renderPreview(component, state) : undefined,
      }}
      fallback={<StandInContext.Provider value>{passedFallback ?? null}</StandInContext.Provider>}
    />
  )
}

/** Demo from the loading state on: the frame stays mounted, and only the code section changes. */
function DemoShell(props: DemoProps & { loading: boolean }) {
  const { renderPreview, primary, secondary, className, loading, ...rest } = props
  // The loading props: the current ones while loading, then the ones it loaded with.
  const [firstLoadingProps] = React.useState(() => rest as LoadingProps)
  const loadingProps = loading ? (rest as LoadingProps) : firstLoadingProps

  const [loaded, setLoaded] = React.useState<DemoCodeState | null>(null)
  const onState = React.useCallback(
    (next: DemoCodeState) => setLoaded((prev) => (sameState(prev, next) ? prev : next)),
    []
  )
  const live = loading ? null : loaded
  const state: DemoState = { loading: !live }

  const scope = useScopeAttributes()
  // Variant swaps anchor on the whole demo (the preview and code both
  // reflow), held at the variant bar, as in the source.
  const { containerRef: variantAnchorRef, anchorScroll: anchorVariantScroll } =
    useScrollAnchor<HTMLDivElement>()
  const barRef = React.useRef<HTMLDivElement | null>(null)

  const variantNames = React.useMemo(
    () => live?.variants ?? Object.keys(loadingProps.components ?? {}),
    [live?.variants, loadingProps.components]
  )
  const items = React.useMemo(() => variantItems(variantNames), [variantNames])
  const selected = live?.selectedVariant ?? loadingProps.initialVariant ?? items[0]?.value
  const component = live ? live.component : loadingProps.component
  const slugs = live?.slugs ?? fallbackSlugs(loadingProps, loadingProps.fileNames ?? [])
  const collapsible = isOn(rest.collapse)

  const codeLoading = (
    <CodeBlockSectionLoading
      fallback={loadingProps}
      collapsible={collapsible}
      embedded
      primary={primary}
      secondary={secondary}
      className={styles.code}
    />
  )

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
              disabled={!live}
              onValueChange={(value) => {
                if (value == null || !live) return
                if (barRef.current) anchorVariantScroll(barRef.current, SWAP_ANCHOR_MS)
                live.selectVariant(value)
              }}
              primary={primary}
              secondary={secondary}
              className={styles.variantSelect}
            />
          </div>
        ) : null}
        <div className={styles.stage}>
          {live?.error ? (
            <div role="alert" className={styles.error}>
              {live.error}
            </div>
          ) : null}
          <div className={styles.preview}>
            {renderPreview ? renderPreview(component, state) : component}
          </div>
        </div>
        {loading ? (
          codeLoading
        ) : (
          <LazyContent<DemoCodeProps>
            content={loadCode}
            props={{
              ...(rest as ContentProps<DemoOptions>),
              collapsible,
              primary,
              secondary,
              className: styles.code,
              onState,
            }}
            fallback={codeLoading}
          />
        )}
      </div>
    </div>
  )
}
