'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { DisclosureGlyph } from '../../disclosure/collapsible'
import { Icon, type IconName } from '../../foundations/icon'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './tree.module.css'

/*
 * Tree (§9.18) [D224]: nested folders and documents, a bylaws outline
 * (articles over sections), anything that opens level by level. Composed of
 * `TreeItem`s, nested as JSX: an item with items inside is a folder. An ARIA
 * tree: Up and Down move through the rows shown, Right opens a folder or
 * enters it, Left closes it or goes to its parent (mirrored right to left),
 * Home and End go to the ends, Enter picks (and follows its link). Rows hang
 * on the Sidebar Nav's hairline guide (§9.15); a folder shows the D109
 * disclosure glyph; the picked row takes the start-edge bar and weight 700.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: tree.module.css; CVA function `tree`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: `aria-expanded` → the glyph turns inward; `aria-selected` → the
 *   --border-size-2-25 start-edge bar in --primary12 and --font-weight-7;
 *   the row `:hover` → --role-soft-hover [D181]; `:focus-visible` → the
 *   ring inset on the row.
 * - Parts: base, group, item, row, toggle, icon, label, link, end.
 */
export const tree = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof tree>

interface TreeContextValue {
  selectedId?: string
  /** The one row Tab reaches: the focused, else the picked, else the first, or the open row nearest it when that one is in a closed folder. */
  tabStopId?: string
  setFocusId: (id: string) => void
  isExpanded: (id: string) => boolean
  setExpanded: (id: string, open: boolean) => void
  select: (id: string) => void
}

const TreeContext = React.createContext<TreeContextValue | null>(null)
const LevelContext = React.createContext(1)

type ItemProps = { id?: string; children?: React.ReactNode }

/** The ids of the items holding `id`, read from the children's props. */
function ancestors(children: React.ReactNode, id: string | undefined, trail: string[] = []): string[] | null {
  if (id == null) return null
  for (const child of React.Children.toArray(children)) {
    if (!React.isValidElement<ItemProps>(child)) continue
    if (child.props.id === id) return trail
    const found = child.props.id != null ? ancestors(child.props.children, id, [...trail, child.props.id]) : null
    if (found) return found
  }
  return null
}

function firstItemId(children: React.ReactNode): string | undefined {
  for (const child of React.Children.toArray(children)) {
    if (React.isValidElement<ItemProps>(child) && child.props.id != null) return child.props.id
  }
  return undefined
}

/** Props for Tree: its name, its items, which is picked and which are open. */
export type TreeProps = {
  /** The tree's accessible name: "Documents". */
  label: string
  /** The top level: `TreeItem`s. */
  children: React.ReactNode
  /** The picked item's id. */
  selectedId?: string
  /** Called with an item's id when it's picked. */
  onSelect?: (id: string) => void
  /** The open folders' ids, controlled. */
  expanded?: readonly string[]
  /** The folders first open. Default: those holding the picked item. */
  defaultExpanded?: readonly string[]
  /** Called with the open folders' ids when one opens or closes. */
  onExpandedChange?: (expanded: string[]) => void
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/** Nested folders and documents (§9.18). */
export function Tree(props: TreeProps) {
  const { label, children, selectedId, onSelect, expanded: expandedProp, defaultExpanded, onExpandedChange, primary, secondary, className } = props
  const { direction } = useLocale()
  const scope = useScopeAttributes()
  const root = React.useRef<HTMLUListElement | null>(null)
  const [own, setOwn] = React.useState<string[]>(() => [...(defaultExpanded ?? ancestors(children, selectedId) ?? [])])
  const open = new Set(expandedProp ?? own)
  const [focusId, setFocusId] = React.useState<string | null>(null)

  // The tab stop is a rendered row: an item inside a closed folder hands it to its outermost closed folder.
  const shown = (id: string | null | undefined) => {
    const path = id == null ? null : ancestors(children, id)
    if (id == null || path == null) return undefined
    return path.find((ancestor) => !open.has(ancestor)) ?? id
  }
  const context: TreeContextValue = {
    selectedId,
    tabStopId: shown(focusId) ?? shown(selectedId) ?? firstItemId(children),
    setFocusId,
    isExpanded: (id) => open.has(id),
    setExpanded: (id, next) => {
      const set = new Set(open)
      if (next) set.add(id)
      else set.delete(id)
      if (expandedProp === undefined) setOwn([...set])
      onExpandedChange?.([...set])
    },
    select: (id) => onSelect?.(id),
  }

  // The keys walk the rows as rendered: a closed folder renders no children.
  const onKeyDown = (event: React.KeyboardEvent) => {
    // With a modifier the keys are the browser's: Alt ← goes back.
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const item = (event.target as Element).closest<HTMLElement>('[role="treeitem"]')
    if (!item || !root.current) return
    const rows = [...root.current.querySelectorAll<HTMLElement>('[role="treeitem"]')]
    const index = rows.indexOf(item)
    const id = item.dataset.id ?? ''
    const folder = item.getAttribute('aria-expanded') != null
    const isOpen = item.getAttribute('aria-expanded') === 'true'
    const go = (target: HTMLElement | null | undefined) => target?.focus()
    const openKey = direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const closeKey = direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    switch (event.key) {
      case 'ArrowDown':
        go(rows[index + 1])
        break
      case 'ArrowUp':
        go(rows[index - 1])
        break
      case 'Home':
        go(rows[0])
        break
      case 'End':
        go(rows[rows.length - 1])
        break
      case openKey:
        if (folder && !isOpen) context.setExpanded(id, true)
        else if (folder) go(item.querySelector<HTMLElement>(':scope > [role="group"] > [role="treeitem"]'))
        break
      case closeKey:
        if (folder && isOpen) context.setExpanded(id, false)
        else go(item.parentElement?.closest<HTMLElement>('[role="treeitem"]'))
        break
      case 'Enter':
      case ' ': {
        // A row with a link follows it, and the click picks the row (once); one without is picked here.
        const anchor = item.querySelector<HTMLAnchorElement>(':scope > div a')
        if (anchor) anchor.click()
        else context.select(id)
        break
      }
      default:
        return
    }
    event.preventDefault()
  }

  return (
    <TreeContext.Provider value={context}>
      <ul ref={root} {...scope} role="tree" aria-label={label} className={tree({ primary, secondary, className })} onKeyDown={onKeyDown}>
        {children}
      </ul>
    </TreeContext.Provider>
  )
}

/** Props for TreeItem: its id and name, where it leads, its icon, what follows its name, and its items. */
export type TreeItemProps = {
  /** A key unique in the tree. */
  id: string
  /** Its name. */
  label: React.ReactNode
  /** Where it leads; Enter and a click on its name follow it. */
  href?: string
  /** A router link for its name, e.g. `<NextLink href={href} />`. Default: `<a href>`. */
  render?: React.ReactElement<{ href?: string; className?: string; tabIndex?: number; children?: React.ReactNode }>
  /** Its icon. Default: a folder for a folder, a page for a leaf. */
  icon?: IconName
  /** After its name, at the row's end: a count, a Badge. */
  end?: React.ReactNode
  /** Its items, nested `TreeItem`s: with them, it's a folder. */
  children?: React.ReactNode
  className?: string
}

/** One node: a folder when it holds items (§9.18). */
export function TreeItem(props: TreeItemProps) {
  const { id, label, href, render, icon, end, children, className } = props
  const tree = React.useContext(TreeContext)
  const level = React.useContext(LevelContext)
  const folder = React.Children.count(children) > 0
  const open = folder && (tree?.isExpanded(id) ?? false)
  const selected = tree?.selectedId === id
  const tabStop = tree?.tabStopId === id
  const name = <span className={styles.label}>{label}</span>
  const link =
    href == null && render == null
      ? name
      : React.cloneElement(render ?? <a href={href} />, { className: styles.link, tabIndex: -1, children: name })
  return (
    <li
      role="treeitem"
      data-id={id}
      aria-level={level}
      aria-expanded={folder ? open : undefined}
      aria-selected={selected}
      tabIndex={tabStop ? 0 : -1}
      className={cx(styles.item, className)}
      onFocus={(event) => {
        if (event.target === event.currentTarget) tree?.setFocusId(id)
      }}
    >
      <div
        className={styles.row}
        onClick={(event) => {
          if (folder && !(event.target as Element).closest('a')) tree?.setExpanded(id, !open)
          tree?.select(id)
        }}
      >
        <span className={styles.toggle} aria-hidden="true">
          {folder ? <DisclosureGlyph size="row" /> : null}
        </span>
        <Icon name={icon ?? (folder ? (open ? 'folder_open' : 'folder') : 'description')} size="inline" className={styles.icon} />
        {link}
        {end != null ? <span className={styles.end}>{end}</span> : null}
      </div>
      {open ? (
        <LevelContext.Provider value={level + 1}>
          <ul role="group" className={styles.group}>
            {children}
          </ul>
        </LevelContext.Provider>
      ) : null}
    </li>
  )
}
