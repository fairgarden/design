'use client'

import * as React from 'react'
import { cva } from 'class-variance-authority'
import { useContentFrame } from '@fairgarden/docs/CodeHighlighter'
import type { ContentFrameProps } from '@fairgarden/docs/CodeHighlighter/types'
import { useScrollAnchor } from '@fairgarden/docs/useScrollAnchor'

import type { CodeBlockOptions } from '../code-block/CodeBlock'
import { isOn, SWAP_ANCHOR_MS, variantItems } from '../code-block/CodeBlockFrame'
import { useCodeBlockWords } from '../code-block/CodeBlockWords'
import { Toggle } from '../../actions/toggle'
import { Select } from '../../forms/select'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './demo.module.css'

/*
 * Demo's frame: the `@fairgarden/docs` ContentFrame component, for the demo
 * factories' `DemoContentFrame`. The engine renders it once, around the
 * loading state and then the loaded code, and it alone renders the live
 * component: the preview hydrates with the page and keeps its state when
 * the code swaps in. It draws the one edge, the variant Select in the
 * preview's corner and any runtime error across its top edge, from the
 * engine's `useContentFrame()`; the code section beneath is its `children`.
 * No `useCode` or `useDemo` here, so it stays light.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: demo.module.css; CVA function `demo`.
 * - Axes: `primary`, `secondary` → scales module classes.
 * - Compound variants: none. Defaults: color axes none [D133].
 * - Color fallback: inherits the scope, and passes both scales to the
 *   variant Select; the code section beneath inherits them.
 * - States: static. The variant Select renders the engine's selection and
 *   is disabled until the code has loaded; a variant change updates the
 *   Select and the preview at once and the code swaps after
 *   --fgd-duration-swap (instant under --motionNotOK). The error (the
 *   engine's, reported through a `CodeControllerContext`) is `role="alert"`
 *   in the danger roles, no shadow. A variant with no component has no
 *   stage: the code follows the variant bar. A `phone` demo's Toggle,
 *   pressed, sets `data-phone` on the stage: the surface narrows to 360 px
 *   (from --md-n-above; the Toggle shows only there).
 * - Parts: base (the root), frame (the one edge), bar (the variant bar),
 *   variantSelect (its Select trigger, in the top-start corner),
 *   phoneToggle (a `phone` demo's width Toggle, at the bar's end), stage
 *   (holds the error, the focus target and the surface), error,
 *   focusTarget (a hidden button before the surface, which the engine's
 *   `useDemo().resetFocus()` focuses), preview (the surface). The code
 *   section's parts are DemoContent's and DemoLoading's.
 * - Scope: none. Container: none; inherits its context.
 *
 * The frame never clips: the error hangs across the preview's top edge and
 * the code's ⋮ hangs past the frame's inline end, so each part
 * rounds its own corners to the frame's inner radius. The surface clips its
 * own content without a scroll container, so a sticky demo still docks. The
 * preview prints as rendered (components carry their own print fallbacks),
 * the variant bar as its selected name and the code in full, black on white.
 */

/** Demo's own content props: JSON, so a demo's props (`<DemoX collapse />`) can carry them. */
export type DemoOptions = CodeBlockOptions & {
  /**
   * Offers the preview at a phone's width, for a demo whose layout changes
   * there (`<DemoX phone />`): a "Phone Width" toggle (the words' `phone`)
   * at the bar's end, from --md-n-above of viewport, narrows the surface
   * to 360 px with the phone page's --size-px-3 margin, so a component that
   * lays out by its own width shows its phone layout, and a framed preview
   * (an email, a page) its narrow one. A fence flag arrives as `'true'`.
   * Default `false`.
   */
  phone?: boolean | 'true'
}

/** Demo's CVA function. */
export const demo = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

/**
 * Props for DemoFrame: what the demo factories hand `DemoContentFrame`, plus
 * the preview hook and scales. The demo's own options (`collapse`) reach it
 * too, as they do every part of a demo, but only the code acts on them.
 */
export type DemoFrameProps = ContentFrameProps<object> & {
  /**
   * Wraps or replaces what renders in the preview surface, such as a docs
   * site's iframe of the demo's own page. Called with the frame's
   * `component`. Default: the component as is. A rendered preview that runs
   * edge to edge cancels the surface's inset with
   * `margin: calc(-1 * var(--demo-inset))`. A function, so pass it from a
   * client component that wraps DemoFrame.
   */
  renderPreview?: (component: React.ReactNode) => React.ReactNode
  /** Primary scale: frame, labels, syntax inks, focus ring. Never defaulted [D133]. */
  primary?: PrimaryScale
  /** Secondary scale: keywords, highlight accent, the selected file tab. Never defaulted. */
  secondary?: RadixScale
  className?: string
}

/**
 * A demo's frame: the live component on the page ground, with a Select of
 * the variants in its top-start corner (two or more), above the code
 * section it is given as `children`: the loading state, then the loaded
 * code.
 */
export function DemoFrame(props: DemoFrameProps) {
  const { component, children, renderPreview, primary, secondary, className } = props
  const offered = isOn((props as DemoOptions).phone)
  const scope = useScopeAttributes()
  const words = useCodeBlockWords()
  const { variants, selectedVariant, selectVariant, hasComponent, error, focusRef } =
    useContentFrame()

  // Variant swaps anchor on the whole demo (the preview and code both reflow),
  // held at the variant bar, as in the source.
  const { containerRef, anchorScroll } = useScrollAnchor<HTMLDivElement>()
  const barRef = React.useRef<HTMLDivElement | null>(null)
  const items = React.useMemo(() => variantItems(variants), [variants])
  // The phone-width toggle, where the demo asks for it, the site gives its words and there is a preview to narrow.
  const phoneToggle = offered && words.phone != null && (hasComponent || renderPreview != null)
  const [phone, setPhone] = React.useState(false)

  const changeVariant = (value: string) => {
    if (barRef.current) anchorScroll(barRef.current, SWAP_ANCHOR_MS)
    selectVariant?.(value)
  }

  return (
    <div {...scope} className={demo({ primary, secondary, className })}>
      <div ref={containerRef} className={styles.frame}>
        {items.length > 1 || phoneToggle ? (
          <div ref={barRef} className={styles.bar}>
            {items.length > 1 ? (
            <Select
              aria-label={words.variant}
              items={items}
              value={selectedVariant}
              // The code selects the variant: nothing can until it has loaded.
              disabled={!selectVariant}
              onValueChange={(value) => {
                if (value != null) changeVariant(value)
              }}
              primary={primary}
              secondary={secondary}
              className={styles.variantSelect}
            />
            ) : null}
            {phoneToggle ? (
              <Toggle size="sm" icon="mobile" pressed={phone} onPressedChange={setPhone} className={styles.phoneToggle}>
                {words.phone}
              </Toggle>
            ) : null}
          </div>
        ) : null}
        {/* A variant with no component has no preview to show, unless one is rendered for it. */}
        {hasComponent || renderPreview ? (
          <div className={styles.stage} data-phone={phoneToggle && phone ? '' : undefined}>
            {error ? (
              <div role="alert" className={styles.error}>
                {error}
              </div>
            ) : null}
            {/* Where `useDemo().resetFocus()` sends the focus: the next Tab enters the preview. */}
            <button
              type="button"
              ref={focusRef}
              tabIndex={-1}
              aria-hidden
              className={styles.focusTarget}
            />
            <div className={styles.preview}>
              {renderPreview ? renderPreview(component) : component}
            </div>
          </div>
        ) : null}
        {children}
      </div>
    </div>
  )
}
