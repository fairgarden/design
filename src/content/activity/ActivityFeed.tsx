'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './activity.module.css'

/*
 * Activity Feed (§12.24) [D227]: who did what to a record, and when: a
 * member's history, a document's versions, an amendment's path. An ordered
 * list, newest first, each entry's avatar on the Timeline's dashed spine
 * (§12.14 [D174]); an entry's detail links what changed (a Text Diff,
 * §12.23).
 *
 * Implementation (CSS Modules + CVA)
 * - Module: activity.module.css; CVA function `activityFeed`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; links own theirs.
 * - Parts: base, item, avatar, body, text, actor, time, detail.
 */
export const activityFeed = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof activityFeed>

/** Props for ActivityFeed: `ol` props and the color axes. */
export type ActivityFeedProps = React.ComponentPropsWithRef<'ol'> & {
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
}

/** Who did what, and when, newest first (§12.24). */
export function ActivityFeed(props: ActivityFeedProps) {
  const { primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  return <ol {...rest} {...scope} className={activityFeed({ primary, secondary, className })} />
}

/** Props for ActivityItem: who, what, when, and what changed. */
export type ActivityItemProps = Omit<React.ComponentPropsWithRef<'li'>, 'children'> & {
  /**
   * Who: their Avatar. Beside an `actor` it is hidden from assistive technology,
   * which reads the name (§10.12), so it holds nothing to press. Without one the entry
   * keeps its place on the spine with a ringed dot (§12.24).
   */
  avatar?: React.ReactNode
  /** Who, by name: "Maya Ortiz". Left out when nobody did it: a deadline that passed, a step the app took. */
  actor?: React.ReactNode
  /**
   * What they did, after their name: "proposed an amendment to Article IV".
   * With no `actor` it is the whole sentence: "Comments closed".
   */
  children: React.ReactNode
  /** When, as the app words it: a `<time>` element. */
  time?: React.ReactNode
  /** What changed: a link to it, a Text Diff, a quote. */
  detail?: React.ReactNode
}

/** One thing done (§12.24). */
export function ActivityItem(props: ActivityItemProps) {
  const { avatar, actor, children, time, detail, className, ...rest } = props
  return (
    <li {...rest} className={cx(styles.item, className)}>
      <span className={styles.avatar} aria-hidden={actor != null || undefined}>
        {avatar}
      </span>
      <div className={styles.body}>
        <p className={styles.text}>
          {actor != null ? (
            <>
              <span className={styles.actor}>{actor}</span>{' '}
            </>
          ) : null}
          {children}
        </p>
        {time != null ? <p className={styles.time}>{time}</p> : null}
        {detail != null ? <div className={styles.detail}>{detail}</div> : null}
      </div>
    </li>
  )
}
