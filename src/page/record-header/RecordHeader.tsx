'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './record-header.module.css'

/*
 * Record Header (§11.18) [D225]: the top of an app's record page (a member,
 * a donor, an event, a document): where it sits (the breadcrumb), what it
 * is (eyebrow, title, status), its key facts, what to do with it, and its
 * tabs. The page's one `h1`; a Section Header (§11.10) opens public pages
 * instead.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: record-header.module.css; CVA function `recordHeader`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; its slots (Breadcrumb, Badge, Buttons, Menu, Tabs) own theirs.
 * - Parts: base, breadcrumb, main, avatar, titles, eyebrow, titleRow, title,
 *   status, facts, fact, factLabel, factValue, actions, tabs.
 * - Container: `base` is the inline-size container. Baseline: the actions
 *   under the title; from 768 px of it, at the title row's end [D163].
 */
export const recordHeader = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type RecordHeaderVariants = VariantProps<typeof recordHeader>

/** Props for RecordHeader: the record's name, where it sits, its status, facts, actions, and tabs. */
export type RecordHeaderProps = Omit<React.ComponentPropsWithRef<'header'>, 'title'> & {
  /** The record's name: the page's heading. */
  title: React.ReactNode
  /** Its heading level. Default 1: the record header opens its page. */
  headingLevel?: 1 | 2
  /** What kind of record, over the title: "Member". */
  eyebrow?: React.ReactNode
  /** A Breadcrumb, above everything. */
  breadcrumb?: React.ReactNode
  /** An Avatar or a logo, before the title. */
  avatar?: React.ReactNode
  /** Its status: a Badge, beside the title. */
  status?: React.ReactNode
  /** Its key facts: `RecordHeaderFact`s. */
  facts?: React.ReactNode
  /** What to do with it: the primary Button first, then the rest; a Menu for more. */
  actions?: React.ReactNode
  /** Its sections: a Tabs list, under a rule. */
  tabs?: React.ReactNode
  /** Primary Radix scale. Never defaulted. */
  primary?: RecordHeaderVariants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: RecordHeaderVariants['secondary']
}

/** The top of a record's page. */
export function RecordHeader(props: RecordHeaderProps) {
  const { title, headingLevel = 1, eyebrow, breadcrumb, avatar, status, facts, actions, tabs, primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  const Heading = `h${headingLevel}` as 'h1' | 'h2'
  return (
    // A long-form print starts the sheet here, not at the heading: what stands over it goes along (utils/print.css).
    <header data-print="head" {...rest} {...scope} className={recordHeader({ primary, secondary, className })}>
      {breadcrumb != null ? <div className={styles.breadcrumb}>{breadcrumb}</div> : null}
      <div className={styles.main}>
        {avatar != null ? <div className={styles.avatar}>{avatar}</div> : null}
        <div className={styles.titles}>
          {eyebrow != null ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <div className={styles.titleRow}>
            <Heading className={styles.title}>{title}</Heading>
            {status != null ? <div className={styles.status}>{status}</div> : null}
          </div>
          {facts != null ? <dl className={styles.facts}>{facts}</dl> : null}
        </div>
        {actions != null ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {tabs != null ? <div className={styles.tabs}>{tabs}</div> : null}
    </header>
  )
}

/** Props for RecordHeaderFact: its name and its value. */
export type RecordHeaderFactProps = {
  /** The fact's name: "Member since". */
  label: React.ReactNode
  /** Its value: a date, a number, a link. */
  children: React.ReactNode
  className?: string
}

/** One key fact: its name over its value. */
export function RecordHeaderFact({ label, children, className }: RecordHeaderFactProps) {
  return (
    <div className={cx(styles.fact, className)}>
      <dt className={styles.factLabel}>{label}</dt>
      <dd className={styles.factValue}>{children}</dd>
    </div>
  )
}
