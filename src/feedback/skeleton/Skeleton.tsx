'use client'

import * as React from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { useRender } from '@base-ui/react/use-render'
import { cva, type VariantProps } from 'class-variance-authority'

import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './skeleton.module.css'

/*
 * Skeleton (§10.20): the loading state of text, pictures and controls.
 *
 * A module loads as itself, with a Skeleton wherever its data will go. It lays
 * out both, so nothing moves when the data loads: there is no second layout to
 * keep in step with the first.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: skeleton.module.css; CVA function `skeleton`.
 * - Axes: `shape` → text | box | round; `primary`, `secondary` → scales
 *   module classes (`secondary` unused).
 * - Compound variants: none. A Skeleton with children `covers` them.
 * - Defaults: shape text, or box over children; color axes none [D133].
 * - Color fallback: inherits the scope.
 * - States: none. The mark moves between two opaque mixes of the ground and
 *   its ink, so nothing is see-through and nothing is a gradient. It is
 *   there from the first paint, and still under reduced motion.
 * - Parts: base (its ::after is the mark), lines and words (SkeletonText,
 *   `skeletonWords`), group, with
 *   its contents and status.
 * - Scope: none.
 * - Container: none; inherits its context.
 */
export const skeleton = cva(styles.base, {
  variants: {
    shape: {
      text: styles.text,
      box: styles.box,
      round: styles.round,
    },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

/** SkeletonText over words: a mark for each line they take. */
export const skeletonWords = cva(styles.words, {
  variants: {
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type SkeletonVariants = VariantProps<typeof skeleton>

/** What is loading. */
export type SkeletonShape = NonNullable<SkeletonVariants['shape']>

const size = (value: number | string | undefined) => (typeof value === 'number' ? `${value}px` : value)

/** Props for Skeleton: `span` props, `render`, the shape, its size and the color axes. */
export type SkeletonProps = useRender.ComponentProps<'span'> & {
  /**
   * `text` (default): words, one line of whatever type it is set in. `box`
   * (default over children): an image, a chart, a field, at the radius of a
   * frame. `round`: a circle, or the pill of a Button.
   */
  shape?: SkeletonShape
  /**
   * How wide: a number of pixels, or any CSS size. Text reads best in `ch`.
   * Default: all the room there is. Over a control that leaves some of its
   * row empty, `fit-content`.
   */
  width?: number | string
  /** How tall, for a `box` or a `round`: a number of pixels, or any CSS length. Text takes its line's height. */
  height?: number | string
  /**
   * The control that is loading, for its size: as tall as it is, and as wide
   * as a block in its place, which is what most controls are. It can't be
   * seen or used until it has loaded.
   */
  children?: React.ReactNode
  /** Primary Radix scale: the ink mixed into the ground. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: SkeletonVariants['primary']
  /** Secondary Radix scale, accepted for the shared contract; no part uses it. */
  secondary?: SkeletonVariants['secondary']
}

/**
 * One thing that is loading, in the room it will take. Put it inside the
 * component the data will go in: a heading, a row, a cell. Wrap everything
 * that loads together in a `SkeletonGroup`, which says so to those who can't
 * see it: a Skeleton alone says nothing.
 */
export function Skeleton(props: SkeletonProps) {
  const { render, ref, className, style, shape, width, height, children, primary, secondary, ...rest } = props
  const scope = useScopeAttributes()
  const covers = children != null && children !== false
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    props: mergeProps<'span'>(
      {
        ...scope,
        'aria-hidden': true,
        className: skeleton({
          shape: shape ?? (covers ? 'box' : 'text'),
          primary,
          secondary,
          className: cx(covers && styles.covers, className),
        }),
        style: {
          '--skeleton-width': size(width),
          '--skeleton-height': size(height),
          ...style,
        } as React.CSSProperties,
        children,
      },
      rest
    ),
  })
}

/** Props for SkeletonText: `span` props, `render`, the lines and the color axes. */
export type SkeletonTextProps = Omit<SkeletonProps, 'shape' | 'width' | 'height' | 'children'> & {
  /** How many lines it usually runs to. Default 3. Not used with `children`. */
  lines?: number
  /** How wide the last line is, so it reads as a paragraph's end. Default `60%`. */
  lastWidth?: number | string
  /**
   * Words about as long as the text that is loading. They are only for its
   * length, and never seen: there is a mark for each line they take, however
   * many that is at this width.
   */
  children?: React.ReactNode
}

/**
 * Several lines of text: a paragraph, or anything that wraps. Put it in the
 * element, or the type role, the words will have. Where nothing may move at any
 * width, give it words as long as the text that is loading.
 */
export function SkeletonText(props: SkeletonTextProps) {
  const { render, ref, className, lines = 3, lastWidth = '60%', children, primary, secondary, ...rest } = props
  const scope = useScopeAttributes()
  const worded = children != null && children !== false
  const count = Math.max(1, Math.round(lines))
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    props: mergeProps<'span'>(
      {
        ...(worded ? scope : {}),
        'aria-hidden': true,
        className: worded ? skeletonWords({ primary, secondary, className }) : cx(styles.lines, className),
        children: worded
          ? children
          : Array.from({ length: count }, (_, index) => (
              <Skeleton
                key={index}
                width={count > 1 && index === count - 1 ? lastWidth : undefined}
                primary={primary}
                secondary={secondary}
              />
            )),
      },
      rest
    ),
  })
}

/** How long a load takes before it is worth saying. */
const SAY_AFTER_MS = 1000

/** Props for SkeletonGroup: `div` props, `render` and the words that say what is loading. */
export type SkeletonGroupProps = useRender.ComponentProps<'div'> & {
  /**
   * Required. What is loading, for assistive technology: "Loading your
   * services…". Said once, and only if it takes more than a second.
   */
  label: React.ReactNode
}

/**
 * Everything that loads together. Its children are laid out as if it were not
 * there, so it can go wherever the loaded content will. Nobody can focus,
 * press or be read what is in it.
 *
 * Render the content in its place once it has loaded, or an Empty State if
 * there is none, or an Alert if it failed.
 */
export function SkeletonGroup(props: SkeletonGroupProps) {
  const { render, ref, className, label, children, ...rest } = props
  const [late, setLate] = React.useState(false)
  React.useEffect(() => {
    const timer = setTimeout(() => setLate(true), SAY_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])
  return useRender({
    defaultTagName: 'div',
    render,
    ref,
    props: mergeProps<'div'>(
      {
        className: cx(styles.group, className),
        children: (
          <>
            <div className={styles.contents} aria-busy="true" aria-hidden="true" inert>
              {children}
            </div>
            {/*
             * There from the start, and empty: only words that arrive in it are
             * said. Beside what is busy, not in it: assistive technology may
             * hold back what is said in there until it is done.
             */}
            <span role="status" className={styles.status}>
              {late ? label : null}
            </span>
          </>
        ),
      },
      rest
    ),
  })
}
