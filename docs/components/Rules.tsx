import type * as React from 'react'
import styles from './rules.module.css'

/**
 * A list of the design system's rules, on an Overview page (the rules every
 * part follows) or in a component's System section (its own). Write each
 * `Rule` on one line, so it stays readable on GitHub.
 */
export function Rules({ children }: { children: React.ReactNode }) {
  return <ul className={styles.rules}>{children}</ul>
}

/**
 * One rule. `id` is its number and its anchor: `COLOR-3` is linked to as
 * `page.mdx#COLOR-3`. In capitals it never meets a heading's id, such as the
 * `table-1` a page gets when two of its headings say "Table". Start with the
 * rule itself, in bold: `scripts/system.mjs` lists those words on the System
 * page. A number is never used again, so a retired rule leaves a gap.
 */
export function Rule({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <li id={id} className={styles.rule}>
      <a href={`#${id}`} className={styles.id}>
        {id}
      </a>
      <div className={styles.text}>{children}</div>
    </li>
  )
}

/** A link's words. A rule's number, such as COLOR-3, never breaks at its hyphen. */
export function RuleNumber({ children }: { children?: React.ReactNode }) {
  if (typeof children !== 'string' || !/^[A-Z0-9-]+-\d+$/.test(children)) return children
  return <span className={styles.number}>{children}</span>
}
