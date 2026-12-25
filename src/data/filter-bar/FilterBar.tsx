'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { useMergedRef } from '../../utils/assignRef'
import { useDockedFoot } from '../../utils/dockedFoot'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, type Words } from '../../utils/words'
import styles from './filter-bar.module.css'

/*
 * Filter Bar and Selection Bar (§8.17) [D222]: what a list shows, and what
 * to do with the rows picked from it. The filter bar sits above a Table or
 * an Editable Table (§8.2, §8.15): a saved view (a Select), the filters in
 * force as removable Chips (§9.6), an "Add filter" Menu (§10.16), Clear, and
 * the count of what matches, said as a status. The selection bar docks at
 * the page's foot, and only while rows are picked: full width, opaque,
 * ≥ 44 px, its rule on its content side. It stands on a Docked Panel, and a
 * toast stands on it.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: filter-bar.module.css; CVA functions `filterBar`, `selectionBar`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; the Chips, Menu, Select and Buttons own theirs.
 * - Parts: base, views, filters, add, summary, selection, count, selectionActions.
 * - Container: none; the row wraps.
 */
export const filterBar = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

export const selectionBar = cva(styles.selection, {
  variants: {
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof filterBar>

type ClearProps =
  | {
      /** Removes every filter. With it, a Clear button follows the filters. */
      onClear: (() => void) | undefined
      /** The Clear button's words: "Clear filters". */
      clearLabel: React.ReactNode
    }
  | { onClear?: undefined; clearLabel?: React.ReactNode }

/** Props for FilterBar: the group's name, the view, the filters in force and the count. */
export type FilterBarProps = Omit<React.ComponentPropsWithRef<'div'>, 'children'> &
  ClearProps & {
    /** The group's accessible name: "Filters". */
    label: string
    /** A saved view: a Select of the list's views. */
    views?: React.ReactNode
    /** The filters in force: Chips with `onRemove`. */
    children?: React.ReactNode
    /** Adds a filter: a Menu whose trigger reads "Add filter". */
    add?: React.ReactNode
    /** What matches, said as a status when it changes: "24 members". */
    summary?: React.ReactNode
    /** Primary Radix scale. Never defaulted. */
    primary?: Variants['primary']
    /** Secondary Radix scale. Never defaulted. */
    secondary?: Variants['secondary']
  }

/** The filters above a list. */
export function FilterBar(props: FilterBarProps) {
  const { label, views, children, add, summary, onClear, clearLabel, primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  const hasFilters = React.Children.count(children) > 0
  const filters = React.useRef<HTMLDivElement | null>(null)
  const focused = React.useRef<Element | null>(null)
  // The Clear button goes with the filters it clears, and so does the last Chip with its ×: a
  // keyboard that pressed either would start again from the top of the page (WCAG 2.4.3). Focus
  // goes to what is left of the bar, a Chip or the button that adds one. A Chip that leaves
  // others behind hands focus to its neighbor first, and an app may move it elsewhere.
  React.useEffect(() => {
    const gone = focused.current
    if (gone == null || gone.isConnected) return
    focused.current = null
    queueMicrotask(() => {
      const bar = filters.current?.parentElement
      if (!bar || bar.ownerDocument.activeElement !== bar.ownerDocument.body) return
      const left = 'button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]'
      ;(filters.current?.querySelector<HTMLElement>(left) ?? bar.querySelector<HTMLElement>(left))?.focus()
    })
  })
  return (
    <div {...rest} {...scope} role="group" aria-label={label} className={filterBar({ primary, secondary, className })}>
      {views != null ? <div className={styles.views}>{views}</div> : null}
      <div
        ref={filters}
        className={styles.filters}
        onFocus={(event) => {
          focused.current = event.target
        }}
        onBlur={() => {
          focused.current = null
        }}
      >
        {children}
        {add != null ? <div className={styles.add}>{add}</div> : null}
        {onClear != null && hasFilters ? (
          <Button variant="text" size="sm" onClick={onClear}>
            {clearLabel}
          </Button>
        ) : null}
      </div>
      {summary != null ? (
        <p className={styles.summary} role="status">
          {summary}
        </p>
      ) : null}
    </div>
  )
}

/** Props for SelectionBar: how many rows are picked, what to do with them, and the way out. */
export type SelectionBarProps = Omit<React.ComponentPropsWithRef<'div'>, 'children'> & {
  /** How many rows are picked. At 0 the bar is gone. */
  count: number
  /** The count in words: "3 selected", from a function given the count. */
  countLabel: Words<[count: number]>
  /** What to do with them: Buttons ("Email", "Export"), a Menu for more. */
  actions?: React.ReactNode
  /** Unpicks every row. */
  onClear: () => void
  /** The unpick button's words: "Clear selection". */
  clearLabel: React.ReactNode
  /** Primary Radix scale. Never defaulted. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
}

/** The bar docked at the page's foot while rows are picked. */
export function SelectionBar(props: SelectionBarProps) {
  const { count, countLabel, actions, onClear, clearLabel, primary, secondary, className, ref, ...rest } = props
  const scope = useScopeAttributes()
  const bar = React.useRef<HTMLDivElement | null>(null)
  const setBar = useMergedRef(ref, bar)
  useDockedFoot(bar, 'bar', count > 0)
  // The count is said whenever it changes; the bar itself appears and goes.
  const status = (
    <p className={styles.count} role="status">
      {count > 0 ? say(countLabel, count) : null}
    </p>
  )
  if (count <= 0) return <div className={styles.announcer}>{status}</div>
  return (
    <div {...rest} {...scope} ref={setBar} className={selectionBar({ primary, secondary, className })}>
      {status}
      <div className={styles.selectionActions}>
        {actions}
        <Button variant="text" size="sm" onClick={onClear}>
          {clearLabel}
        </Button>
      </div>
    </div>
  )
}
