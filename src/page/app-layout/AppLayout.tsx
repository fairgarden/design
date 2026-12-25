'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Icon } from '../../foundations/icon'
import type { NavDrawerProps } from '../../navigation/nav-drawer'
import { cx } from '../../utils/className'
import { PanelPlaceContext } from '../../utils/frame'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import type { PageGroundPreset } from '../../utils/scope'
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'
import { PageFrame, PageFrameContext, PageFrameDrawer } from '../page-frame/PageFrame'
import styles from './app-layout.module.css'

/*
 * App Layout (§11.19): the page frame of an app. A skip link, the site
 * header, then the sidebar beside the page, or the page alone in the middle
 * for a step on the way somewhere.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: app-layout.module.css; CVA function `appLayout`. The parts the
 *   Docs Layout has too, and their placement, are the page frame's
 *   (../page-frame).
 * - Axes: `width` (step | text | wide) → widthStep, widthText, widthWide;
 *   `primary`, `secondary` → scales module classes, applied through the
 *   root's Ground.
 * - Compound variants: none. Defaults: `width` text; color axes none.
 * - Color fallback: the root is a `kind="band"` Ground of the page ground
 *   (`preset`, else the scope's page ground, else `paper`); every part
 *   takes its role variables.
 * - States: none of its own. Placement is viewport media only, so the
 *   server HTML paints the final frame [D201]. Where scripting is off
 *   (`scripting: none`), a link to the sidebar stands in for the menu
 *   Button, and the list of contents for its compact bar. While a page is
 *   on its way (`pending`) the root takes `waiting`, the page being left and
 *   the footer `leaving`, and focus that was in that page goes to `main`.
 * - Parts: base (the page), skipLink, frame (the columns), sidebar (its
 *   sticky column), main, tocBar, toc, panelPlace (a Docked Panel's), page (the page's own column),
 *   content, pending and standIn (what stands in for the next page),
 *   footer, sheet (the drawer's), menuButton, menuLink, closed.
 * - Scope: the root re-declares the page ground as a `kind="band"` Ground.
 * - Container: none; page frame on the viewport custom media [D163].
 */
export const appLayout = cva(styles.base, {
  variants: {
    width: {
      step: styles.widthStep,
      text: styles.widthText,
      wide: styles.widthWide,
    },
    // Color axes: never defaulted [D133]; the root's Ground applies them.
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    width: 'text',
  },
})

type AppLayoutVariants = VariantProps<typeof appLayout>

/** How wide a page is: a step on the way somewhere, a page of text and forms, or an editor. */
export type AppLayoutWidth = NonNullable<AppLayoutVariants['width']>

/** Props for AppLayout: `div` props, the frame's slots, the page's width, the page ground, and the color axes. */
export type AppLayoutProps = Omit<React.ComponentPropsWithRef<'div'>, 'children'> & {
    /**
     * The site header: a `NavigationBar` with `wide`, whose `drawer` is an
     * `AppLayoutDrawer`. Its content lines up with the page's edges.
     */
    header?: React.ReactNode
    /**
     * The app's pages: a `SidebarNav`. It fills the sticky start column from
     * --fgd-nav-inline-n-above and, below it, the drawer that
     * `AppLayoutDrawer` opens from the header. Leave it out for a page it
     * doesn't list.
     */
    sidebar?: React.ReactNode
    /**
     * The contents of a page that is a document: a `TableOfContents`. It
     * fills the sticky end column from --xl-n-above; below it, the same
     * element draws as its compact bar, pinned at the top of the page.
     * Omitted, or with nothing in it, neither appears.
     */
    toc?: React.ReactNode
    /** The page. */
    children?: React.ReactNode
    /**
     * What stands in for the next page while it is on its way, such as its
     * title over Skeletons. It shows as far down the window as that page
     * will begin, wherever the reader has scrolled to, and no further than
     * the window's foot. The page being left stays mounted under it. It is unseen
     * and `inert`, so what was typed there is still there if they turn back;
     * the `footer` goes out of sight with it. Focus that was in that page
     * goes to `main`. Leave it out once the page is there.
     */
    pending?: React.ReactNode
    /** A full-width part under the columns, at the foot of the window on a short page. */
    footer?: React.ReactNode
    /**
     * How wide the page is, between equal margins: `text` (default), 48 rem,
     * for text, lists, and forms; `wide`, 76 rem, for an editor with its
     * preview beside it, though beside a `sidebar` the frame has no more
     * than 1080 px for it; `step`, 30 rem in the middle, for the one thing
     * somebody has to do before anything else, with no `sidebar`. For
     * another width, set `--fgd-page-width` on the layout.
     */
    width?: AppLayoutVariants['width']
    /** The page ground: the scope's, else `paper`; `paper`, `white`, or the app's one pastel. */
    preset?: PageGroundPreset
    /** The `main` element's id, the skip link's target. Default "main". */
    mainId?: string
    /** The skip link's words: "Skip to main content". */
    skipLabel: React.ReactNode
    /** Override the page ground's primary. Never defaulted. */
    primary?: AppLayoutVariants['primary']
    /** Override the page ground's secondary. Never defaulted. */
    secondary?: AppLayoutVariants['secondary']
  }

/**
 * The page frame of an app: one page straight on the ground, never in a
 * card. A skip link first (the header's Navigation Bar then renders none),
 * the header, then the sidebar (`SidebarNav`, a sticky 240 px column from
 * --fgd-nav-inline-n-above; below it the header's menu Button opens the
 * same navigation in the drawer) beside the page, between the same margin at
 * its start and its end. That safe margin, `--fgd-page-safe-margin`, is 24
 * px on a phone, 32 px from --md-n-above and 40 px from --lg-n-above: room
 * for a control that hangs off a part of the page, such as a ⋮ menu. A
 * document's contents take a third column from --xl-n-above. Every
 * placement is CSS, so the first paint is the final frame, and it works with
 * scripting off. Print keeps the page alone.
 *
 * Documentation, with code blocks and a tree of pages, takes the
 * `DocsLayout`.
 */
export function AppLayout(props: AppLayoutProps) {
  const { header, children, pending, footer, width, mainId = 'main', className, ...rest } = props
  const sidebarId = React.useId()
  const waiting = shows(pending)
  const mainRef = React.useRef<HTMLElement | null>(null)
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  useFocusInMain(waiting, mainRef, contentRef)
  // Where a DockedPanel in the page is drawn. State, not a ref: one that is open already waits for it.
  const [panelPlace, setPanelPlace] = React.useState<HTMLElement | null>(null)
  return (
    <PanelPlaceContext.Provider value={panelPlace}>
      <PageFrame
        {...rest}
        parts={styles}
        header={header}
        footer={
          shows(footer) ? (
            <div className={cx(styles.footer, waiting && styles.leaving)} inert={waiting}>
              {footer}
            </div>
          ) : null
        }
        panelPlace={<div ref={setPanelPlace} className={cx(styles.panelPlace, waiting && styles.leaving)} inert={waiting} />}
        mainId={mainId}
        // Focus can be put here, and not found by Tab.
        mainProps={{ ref: mainRef, tabIndex: -1 }}
        sidebarId={sidebarId}
        className={appLayout({ width, className: cx(waiting && styles.waiting, !shows(header) && styles.bare, className) })}
      >
        <div className={styles.page}>
          <div ref={contentRef} className={cx(styles.content, waiting && styles.leaving)} inert={waiting}>
            {children}
          </div>
          {waiting ? (
            <div className={styles.pending}>
              <div className={styles.standIn}>{pending}</div>
            </div>
          ) : null}
        </div>
      </PageFrame>
    </PanelPlaceContext.Provider>
  )
}

/** Whether a slot has anything in it. */
const shows = (slot: React.ReactNode) => slot != null && slot !== false

/**
 * Keeps focus from being lost as pages change. A link followed in the page
 * being left goes out of reach with it, and then goes: the browser would drop
 * focus on the document, and Tab would start over from the top, or from
 * nowhere. It goes to `main` instead, which is there throughout, so whoever
 * goes by keyboard or by ear is where the next page will be. Focus anywhere
 * else, on a link in the sidebar or on something they have moved to since,
 * stays where it is.
 */
function useFocusInMain(
  waiting: boolean,
  mainRef: React.RefObject<HTMLElement | null>,
  contentRef: React.RefObject<HTMLElement | null>
) {
  const was = React.useRef(waiting)
  useIsoLayoutEffect(() => {
    const main = mainRef.current
    if (main === null) return undefined
    const { ownerDocument } = main
    const toMain = () => main.focus({ preventScroll: true })
    const isLost = () => ownerDocument.activeElement === null || ownerDocument.activeElement === ownerDocument.body
    let frame: number | undefined
    // A frame on: whatever closes with the page, a menu it was picked from, has then put focus back where it wants it.
    const inAFrame = (check: () => void) => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(check)
    }
    // Not as the app opens: focus is the browser's to place then.
    if (was.current !== waiting) {
      was.current = waiting
      if (waiting && contentRef.current?.contains(ownerDocument.activeElement)) toMain()
      else {
        inAFrame(() => {
          if (isLost()) toMain()
        })
      }
    }
    // While it waits, whatever had focus can still go: that menu, once it has closed. Not every browser says so with an event of focus,
    // but it is a change to the page. Whoever has tabbed on out of it, to the browser's own controls, is let be: they would never get there.
    const changes = new MutationObserver(() =>
      inAFrame(() => {
        if (isLost() && ownerDocument.hasFocus()) toMain()
      })
    )
    if (waiting) changes.observe(ownerDocument.body, { childList: true, subtree: true })
    return () => {
      changes.disconnect()
      if (frame !== undefined) cancelAnimationFrame(frame)
    }
  }, [waiting, mainRef, contentRef])
}

/** Props for AppLayoutDrawer: NavDrawer's, less the list it builds itself. */
export type AppLayoutDrawerProps = Omit<NavDrawerProps, 'nav' | 'sections' | 'children' | 'navLabel'>

/**
 * The app layout's drawer: a `NavDrawer` whose sheet shows the layout's
 * `sidebar`. Put it in the header's `drawer` slot: the Navigation Bar shows
 * its menu Button below --fgd-nav-inline-n-above, exactly where the sidebar
 * column is absent. Leave it out with the `sidebar`, on a page that has
 * none. It moves focus, traps it, closes, and returns it as the `NavDrawer`
 * does. Where scripting is off, a link in the Button's place shows the
 * sidebar at the top of the page, and another closes it, leaving the page
 * where it is.
 */
export function AppLayoutDrawer(props: AppLayoutDrawerProps) {
  const { label, closeLabel, className, triggerClassName } = props
  const layout = React.useContext(PageFrameContext)
  return (
    <>
      <PageFrameDrawer
        {...props}
        className={cx(styles.sheet, className)}
        triggerClassName={cx(styles.menuButton, triggerClassName)}
      />
      {layout?.sidebarId != null ? (
        <>
          <a href={`#${layout.sidebarId}`} className={cx(styles.menuLink, styles.menuOpen)}>
            <Icon name="menu" size="tag" weight="interactive" />
            <span className={styles.menuLabel}>{label}</span>
          </a>
          <span id={`${layout.sidebarId}-closed`} className={styles.closed} />
          <a href={`#${layout.sidebarId}-closed`} className={cx(styles.menuLink, styles.menuClose)}>
            <Icon name="close" size="tag" weight="interactive" />
            <span className={styles.menuLabel}>{closeLabel}</span>
          </a>
        </>
      ) : null}
    </>
  )
}
