'use client'

import * as React from 'react'
import { Collapsible as BaseCollapsible } from '@base-ui/react/collapsible'
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import { cva, type VariantProps } from 'class-variance-authority'

import { DisclosureGlyph, disclosureGlyphHost } from '../../disclosure/collapsible'
import { Button } from '../../actions/button'
import { Link } from '../../actions/link'
import { Icon, type IconName } from '../../foundations/icon'
import { Tooltip, TooltipPopup } from '../../overlays/tooltip'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { formatInteger } from '../../utils/numerals'
import type { Status } from '../../utils/StatusGlyph'
import { StatusMark } from '../../utils/StatusMark'
import { isCurrentPath } from '../../utils/navigation'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { say, VisuallyHidden, type Words } from '../../utils/words'
import styles from './sidebar-nav.module.css'

/*
 * Sidebar Navigation (§9.15) [D202, D219]: the docs layout's page tree, one
 * component in the desktop column and inside the mobile drawer; an app's
 * navigation too, its pages with icons, counts and statuses, and the column
 * able to close to a rail of icons.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: sidebar-nav.module.css; CVA function `sidebarNav`.
 * - Axes: `collapsed` (the rail) → `collapsed`; `primary`, `secondary` →
 *   scales module classes.
 * - Compound variants: none. Defaults: none; color axes none.
 * - Color fallback: inherits the scope.
 * - States: group headings are Link `kind="nav"` (bare text): `:hover` →
 *   the --role-accent underline at --border-size-2 [D181];
 *   `aria-current="page"` → the --border-size-2-25 underline and weight
 *   700. Page links are Link `kind="nav"` with `list`: `:hover` →
 *   --role-link-hover only (plus the underline where it is --primary12)
 *   [D181]; `aria-current="page"` → the --border-size-2-25 start-edge bar
 *   over the guide and weight 700, whose width every label reserves, so
 *   the current page never rewraps a line. Collapsible Trigger
 *   `data-panel-open` → the D109 glyph turns inward in --primary12, with
 *   the press already [D271]; Panel `data-starting-style` / `data-ending-style` → the clip reveal, instant
 *   under --motionNotOK. `:focus-visible` → the ring, inset inside rows.
 * - Parts: base (the nav), railToggle, groups, group, headingRow, heading,
 *   toggle, glyph, panel, list, item, link, icon, initial, label, labelText,
 *   marks (the count and status's slot), count, status.
 * - Rail [D219, D241]: `collapsed` hides the headings, the labels (still
 *   each link's name) and the subpages, and stacks each page's icon over a
 *   slot for its count and status, held even when empty, so a count that
 *   loads after the first render never resizes a row; a tooltip names the
 *   page. The app keeps `collapsed`, in a
 *   preference read before the first render; groups never persist.
 * - Scope: none. Container: none; its host (the docs layout's column or
 *   the drawer's Scroll Area) sets its width.
 * - Data: `items` is plain data ({ title, href, items }), so it can come
 *   from the docs engine's sitemap (utils/docs `toSidebarItems`) or a CMS.
 */
export const sidebarNav = cva(styles.base, {
  variants: {
    collapsed: {
      true: styles.collapsed,
    },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type SidebarNavVariants = VariantProps<typeof sidebarNav>

/** One entry of the page tree: a group (top level, with `items`), a page, or a page with subpages. */
export interface SidebarNavItem {
  /** The link text, authored in sentence case; a group heading sets its own caps. */
  title: string
  /** The page. Omitted on a group, whose heading is then plain text. */
  href?: string
  /**
   * At the top level: the group's pages, under its caps heading. On a page:
   * its subpages, one level deeper on an indented guide. Nest no deeper.
   */
  items?: readonly SidebarNavItem[]
  /** Marks the current page. Default: its path equals `currentPath`. */
  current?: boolean
  /**
   * A collapsible group's initial state. Default: open when it holds the
   * current page.
   */
  defaultOpen?: boolean
  /** A leading icon, as an app's navigation has; the rail shows it alone (without one, the title's first letter). */
  icon?: IconName
  /** A count at the row's end: new applications, unread messages. `0` shows none. */
  count?: number
  /** A status glyph at the row's end: a page that needs attention. */
  status?: Status
  /** The status as words, read with the glyph: "Needs review". */
  statusLabel?: string
}

type SidebarNavCollapsibleProps =
  | {
      /**
       * Groups become independent Collapsibles, each heading with the disclosure
       * glyph; the group holding the current page opens by default. Default
       * `false`: every group open, no toggles.
       */
      collapsible: boolean | undefined
      /**
       * The accessible name of a linked group's toggle: "Guides pages", from
       * a function given the group's title.
       */
      toggleLabel: Words<[title: string]>
    }
  | { collapsible?: false; toggleLabel?: Words<[title: string]> }

type SidebarNavRailProps =
  | {
      /**
       * The column can close to a rail of icons, by a button at its top:
       * wide screens only, so pass it to the column's SidebarNav, never the
       * drawer's. Default `false`.
       */
      rail: boolean | undefined
      /** The button's name while open: "Close the sidebar". */
      collapseLabel: React.ReactNode
      /** The button's name in the rail: "Open the sidebar". */
      expandLabel: React.ReactNode
    }
  | { rail?: false; collapseLabel?: React.ReactNode; expandLabel?: React.ReactNode }

/** Props for SidebarNav: `nav` props, the page tree, the current path, the rail, and the color axes. */
export type SidebarNavProps = SidebarNavOwnProps & SidebarNavCollapsibleProps & SidebarNavRailProps

type SidebarNavOwnProps = Omit<React.ComponentPropsWithRef<'nav'>, 'children'> & {
    /**
     * The page tree: groups (a caps heading over its pages) and, rarely,
     * top-level pages. Plain data, so the desktop column and the drawer
     * render the same object.
     */
    items: readonly SidebarNavItem[]
    /** The current page's URL path; its link takes `aria-current="page"`. */
    currentPath?: string
    /** The landmark's name: "Documentation". */
    label: string
    /**
     * Builds each anchor, such as `(href) => <NextLink href={href} />`.
     * Default: a plain `<a href>`.
     */
    renderLink?: (href: string) => React.ReactElement
    /**
     * In the rail. Keep it in a preference the first render reads, so the
     * page never paints the column and then the rail. Uncontrolled
     * without it.
     */
    collapsed?: boolean
    /** The rail's initial state, uncontrolled. Default `false`. */
    defaultCollapsed?: boolean
    /** Called with the next state when the rail button is pressed. */
    onCollapsedChange?: (collapsed: boolean) => void
    /** A page's count as words, read instead of the digits: "3 new", from a function given the count. Default: the digits. */
    countLabel?: Words<[count: number]>
    /** Override the scope's primary. Never defaulted. */
    primary?: SidebarNavVariants['primary']
    /** Override the scope's secondary. Never defaulted. */
    secondary?: SidebarNavVariants['secondary']
  }

interface SidebarNavContextValue {
  currentPath?: string
  collapsible: boolean
  toggleLabel?: Words<[title: string]>
  renderLink?: (href: string) => React.ReactElement
  collapsed?: boolean
  countLabel?: Words<[count: number]>
  locale?: string
}

const SidebarNavContext = React.createContext<SidebarNavContextValue>({
  collapsible: false,
})

function isCurrent(item: SidebarNavItem, currentPath: string | undefined) {
  return item.current ?? isCurrentPath(item.href, currentPath)
}

/** Whether the item or any of its descendants is the current page. */
function holdsCurrent(item: SidebarNavItem, currentPath: string | undefined): boolean {
  if (isCurrent(item, currentPath)) return true
  return item.items?.some((child) => holdsCurrent(child, currentPath)) ?? false
}

/** The nearest ancestor that scrolls its block axis (never the page itself). */
function scrollParent(element: HTMLElement): HTMLElement | null {
  const root = element.ownerDocument.scrollingElement
  let node = element.parentElement
  while (node != null && node !== root && node !== element.ownerDocument.body) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node
    }
    node = node.parentElement
  }
  return null
}

const neverChanges = () => () => {}

/** Whether a column has been put in its place already, before the page had its script: by its CSS, the reader, or a browser that opened the page again. */
function placed(scroller: HTMLElement, link: HTMLElement): boolean {
  return scroller.scrollTop !== 0 || getComputedStyle(link).getPropertyValue('scroll-initial-target') === 'nearest'
}

/**
 * The docs page tree: a `nav` of groups, each a caps heading
 * (`typeLabel`, a link to the group's index page when it has one) over its
 * pages on a --role-hairline guide, groups split by hairline rules. The
 * current page takes `aria-current="page"`, the --border-size-2-25
 * start-edge bar, and weight 700. The same component, from the same data,
 * fills the docs layout's column from --fgd-nav-inline-n-above and the
 * drawer below it. On mount, and when the current page changes, the
 * current link is scrolled into view inside the nearest scrolling
 * ancestor (the column or the drawer's Scroll Area), never the page, so
 * nothing moves around it. Hidden in print.
 */
export function SidebarNav(props: SidebarNavProps) {
  const {
    items,
    currentPath,
    label,
    collapsible = false,
    toggleLabel,
    renderLink,
    rail = false,
    collapseLabel,
    expandLabel,
    collapsed: collapsedProp,
    defaultCollapsed = false,
    onCollapsedChange,
    countLabel,
    primary,
    secondary,
    className,
    ref,
    ...rest
  } = props

  const scope = useScopeAttributes()
  const { locale } = useLocale()
  const [uncontrolled, setUncontrolled] = React.useState(defaultCollapsed)
  const collapsed = rail ? (collapsedProp ?? uncontrolled) : false
  const groupsId = React.useId()
  const setCollapsed = (next: boolean) => {
    if (collapsedProp === undefined) setUncontrolled(next)
    onCollapsedChange?.(next)
  }
  const navRef = React.useRef<HTMLElement | null>(null)

  const setRef = React.useCallback(
    (node: HTMLElement | null) => {
      navRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref]
  )

  // Bring the current page into view inside the scroller that holds the
  // nav, never the page. A scroll offset moves nothing in layout, so it is
  // no layout shift; in the docs layout's column, browsers with
  // `scroll-initial-target` (its CSS) have done it before first paint. A
  // page that only now gets its script may have been read for a while: its
  // column stays where it is.
  const asSent = React.useSyncExternalStore(neverChanges, () => false, () => true)
  const waking = React.useRef(asSent)
  React.useLayoutEffect(() => {
    const first = waking.current
    waking.current = false
    const nav = navRef.current
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (nav == null || link == null) return
    const scroller = scrollParent(link)
    if (scroller == null || (first && placed(scroller, link))) return
    const box = scroller.getBoundingClientRect()
    const target = link.getBoundingClientRect()
    if (target.top >= box.top && target.bottom <= box.bottom) return
    scroller.scrollTop += target.top - box.top - (box.height - target.height) / 2
  }, [currentPath])

  // Rebuilt on every render: the functions are usually inline, and the tree re-renders with it anyway.
  const context: SidebarNavContextValue = {
    currentPath,
    // The rail shows every group's pages: no toggles.
    collapsible: collapsible && !collapsed,
    toggleLabel,
    renderLink,
    collapsed,
    countLabel,
    locale,
  }

  return (
    <SidebarNavContext.Provider value={context}>
      <nav
        {...rest}
        {...scope}
        ref={setRef}
        aria-label={label}
        className={sidebarNav({ collapsed, primary, secondary, className })}
      >
        {rail ? (
          <div className={styles.railToggle}>
            <Button
              iconOnly
              size="sm"
              icon={collapsed ? 'left_panel_open' : 'left_panel_close'}
              aria-expanded={!collapsed}
              aria-controls={groupsId}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? expandLabel : collapseLabel}
            </Button>
          </div>
        ) : null}
        <ul id={groupsId} className={styles.groups}>
          {items.map((item) => (
            <li key={item.href ?? item.title} className={styles.group}>
              {item.items != null && item.items.length > 0 ? (
                <SidebarNavGroup item={item} />
              ) : (
                <SidebarNavHeading item={item} />
              )}
            </li>
          ))}
        </ul>
      </nav>
    </SidebarNavContext.Provider>
  )
}

/** A group heading: a caps link to the group's index page, or plain caps text. */
function SidebarNavHeading({ item, id }: { item: SidebarNavItem; id?: string }) {
  const { currentPath, renderLink, collapsed } = React.useContext(SidebarNavContext)
  // A top-level page with an icon, or any in the rail, is a row like the pages under a group.
  const asRow = item.icon != null || collapsed === true
  if (item.href == null) {
    return (
      <span id={id} className={styles.heading}>
        {item.title}
      </span>
    )
  }
  const current = isCurrent(item, currentPath)
  if (asRow) {
    return (
      <RailTip title={item.title} on={collapsed === true}>
        <Link
          id={id}
          kind="nav"
          list
          href={item.href}
          render={renderLink?.(item.href)}
          aria-current={current ? 'page' : undefined}
          className={cx(styles.link, styles.topLink)}
        >
          <Row item={item} />
        </Link>
      </RailTip>
    )
  }
  return (
    <Link
      id={id}
      kind="nav"
      href={item.href}
      render={renderLink?.(item.href)}
      aria-current={current ? 'page' : undefined}
      className={styles.heading}
    >
      <Label text={item.title} />
    </Link>
  )
}

/** A group: its heading over its pages, open (default) or a Collapsible. */
function SidebarNavGroup({ item }: { item: SidebarNavItem }) {
  const { currentPath, collapsible, toggleLabel } = React.useContext(SidebarNavContext)
  const { collapsed } = React.useContext(SidebarNavContext)
  const headingId = React.useId()
  if (collapsed) return <SidebarNavList items={item.items ?? []} label={item.title} />
  const list = <SidebarNavList items={item.items ?? []} labelledBy={headingId} />

  if (!collapsible) {
    return (
      <>
        <SidebarNavHeading item={item} id={headingId} />
        {list}
      </>
    )
  }

  const containsCurrent = holdsCurrent(item, currentPath)
  return (
    <BaseCollapsible.Root defaultOpen={item.defaultOpen ?? containsCurrent} className={styles.collapsible}>
      {item.href != null ? (
        <div className={styles.headingRow}>
          <SidebarNavHeading item={item} id={headingId} />
          <BaseCollapsible.Trigger className={cx(styles.toggle, disclosureGlyphHost)}>
            <VisuallyHidden>{say(toggleLabel, item.title)}</VisuallyHidden>
            <DisclosureGlyph size="chrome" className={styles.glyph} />
          </BaseCollapsible.Trigger>
        </div>
      ) : (
        <BaseCollapsible.Trigger id={headingId} className={cx(styles.headingRow, styles.headingTrigger)}>
          <span className={styles.heading}>{item.title}</span>
          <DisclosureGlyph size="chrome" className={styles.glyph} />
        </BaseCollapsible.Trigger>
      )}
      <BaseCollapsible.Panel className={styles.panel}>{list}</BaseCollapsible.Panel>
    </BaseCollapsible.Root>
  )
}

/** A list of pages on the hairline guide; a page's subpages nest one level in. */
function SidebarNavList({
  items,
  labelledBy,
  label,
}: {
  items: readonly SidebarNavItem[]
  labelledBy?: string
  label?: string
}) {
  const { currentPath, renderLink, collapsed } = React.useContext(SidebarNavContext)
  return (
    <ul className={styles.list} aria-labelledby={labelledBy} aria-label={label}>
      {items.map((item) => {
        const current = isCurrent(item, currentPath)
        return (
          <li key={item.href ?? item.title} className={styles.item}>
            {item.href != null ? (
              <RailTip title={item.title} on={collapsed === true}>
                <Link
                  kind="nav"
                  list
                  href={item.href}
                  render={renderLink?.(item.href)}
                  aria-current={current ? 'page' : undefined}
                  className={styles.link}
                >
                  <Row item={item} />
                </Link>
              </RailTip>
            ) : (
              <span className={cx(styles.link, styles.plain)}>
                <Row item={item} />
              </span>
            )}
            {item.items != null && item.items.length > 0 ? <SidebarNavList items={item.items} /> : null}
          </li>
        )
      })}
    </ul>
  )
}

/** In the rail, the page's title in a tooltip beside its icon; elsewhere the link alone. */
function RailTip({ title, on, children }: { title: string; on: boolean; children: React.ReactElement }) {
  if (!on) return children
  return (
    <Tooltip>
      <BaseTooltip.Trigger render={children} />
      <TooltipPopup side="inline-end">{title}</TooltipPopup>
    </Tooltip>
  )
}

/** A page's row: its icon (or, in the rail, its first letter), its title, then its count and status in one slot. */
function Row({ item }: { item: SidebarNavItem }) {
  const { collapsed, countLabel, locale } = React.useContext(SidebarNavContext)
  const count = item.count != null && item.count > 0 ? item.count : 0
  const digits = count > 0 ? formatInteger(count, locale ?? 'en-US') : null
  return (
    <>
      {item.icon != null ? (
        <Icon name={item.icon} size="tag" className={styles.icon} />
      ) : collapsed ? (
        <span className={styles.initial} aria-hidden="true">
          {Array.from(item.title)[0]}
        </span>
      ) : null}
      <Label text={item.title} />
      {/* The count and status share one slot; the rail holds it even empty, so one arriving later never resizes the row. */}
      {collapsed || digits != null || item.status != null ? (
        <span className={styles.marks}>
          {digits != null && countLabel != null ? (
            <>
              <span className={styles.count} aria-hidden="true">
                {digits}
              </span>
              <VisuallyHidden>{say(countLabel, count)}</VisuallyHidden>
            </>
          ) : digits != null ? (
            <span className={styles.count}>{digits}</span>
          ) : null}
          {item.status != null ? (
            <StatusMark status={item.status} label={item.statusLabel ?? null} />
          ) : null}
        </span>
      ) : null}
    </>
  )
}

/**
 * A label that reserves its weight-700 box: a hidden copy at weight 700
 * shares its grid cell, so becoming current never widens or rewraps it.
 */
function Label({ text }: { text: string }) {
  return (
    <span className={styles.label} data-label={text}>
      <span className={styles.labelText}>{text}</span>
    </span>
  )
}
