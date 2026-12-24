'use client'

import * as React from 'react'

import { Ground } from '../../foundations/ground'
import { NavDrawer, type NavDrawerProps } from '../../navigation/nav-drawer'
import {
  TableOfContentsContext,
  type TableOfContentsContextValue,
} from '../../navigation/table-of-contents'
import { cx } from '../../utils/className'
import { SkipLinkContext } from '../../utils/frame'
import type { PrimaryScale, RadixScale } from '../../utils/scales'
import { GroundContext, isPageGroundPreset, rootScope, type PageGroundPreset } from '../../utils/scope'
import frame from './page-frame.module.css'

/*
 * The page frame the Docs Layout (§11.15) and the App Layout share: a skip
 * link, the header, the sidebar's and the contents' columns beside the page,
 * and the drawer that shows the sidebar where there is no column for it. Not
 * exported on its own: a page takes one of the two layouts.
 *
 * It places what is common to both, and nothing of a side margin: each
 * layout's module composes the parts here under the same names and adds its
 * own, and hands them over as `parts`.
 */

/** The parts a layout's module composes from page-frame.module.css, each under its own name. */
export type PageFramePart = Exclude<keyof typeof frame, 'base' | 'nested' | 'drawerTrigger'>

/** What a layout tells its drawer. */
export interface PageFrameContextValue {
  /** The sidebar navigation, repeated in the drawer below the threshold. */
  sidebar: React.ReactNode
  /** The in-flow sidebar column. */
  sidebarRef: React.RefObject<HTMLDivElement | null>
  /** The sidebar column's id, where there is one and the layout names it: what a link to it goes to. */
  sidebarId?: string
}

/** Provided by a layout; read by its drawer. */
export const PageFrameContext = React.createContext<PageFrameContextValue | null>(null)
PageFrameContext.displayName = 'PageFrameContext'

/** A layout's own props, and the parts its module composes. */
export interface PageFrameProps extends Omit<React.ComponentPropsWithRef<'div'>, 'children'> {
  parts: Readonly<Record<PageFramePart, string>>
  header?: React.ReactNode
  sidebar?: React.ReactNode
  toc?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  /** The place of a docked panel, last in the frame, where the layout has one [D281]. */
  panelPlace?: React.ReactNode
  preset?: PageGroundPreset
  mainId: string
  /** What else the layout sets on `main`. */
  mainProps?: Omit<React.ComponentPropsWithRef<'main'>, 'id' | 'className' | 'children'>
  sidebarId?: string
  skipLabel: React.ReactNode
  primary?: PrimaryScale | null
  secondary?: RadixScale | null
}

/** Below --xl-n-above the one `toc` draws as the compact bar. */
const BAR: TableOfContentsContextValue = { kind: 'bar' }

export function PageFrame(props: PageFrameProps) {
  const {
    parts,
    header,
    sidebar,
    toc,
    children,
    footer,
    panelPlace,
    preset: presetProp,
    mainId,
    mainProps,
    sidebarId,
    skipLabel,
    primary,
    secondary,
    className,
    ...rest
  } = props

  const scope = React.useContext(GroundContext)
  const preset: PageGroundPreset =
    presetProp ?? (isPageGroundPreset(scope.ground) ? scope.ground : 'paper')
  // A page ground round this one, such as an app's body, has seams of its own.
  const nested = scope !== rootScope && scope.kind === 'band'
  const sidebarRef = React.useRef<HTMLDivElement | null>(null)
  const hasSidebar = sidebar != null && sidebar !== false
  const context = React.useMemo<PageFrameContextValue>(
    () => ({ sidebar, sidebarRef, sidebarId: hasSidebar ? sidebarId : undefined }),
    [sidebar, sidebarId, hasSidebar]
  )
  const hasToc = toc != null && toc !== false

  return (
    <SkipLinkContext.Provider value>
      <PageFrameContext.Provider value={context}>
        <Ground
          {...rest}
          kind="band"
          preset={preset}
          primary={primary ?? undefined}
          secondary={secondary ?? undefined}
          render={<div />}
          className={cx(nested && frame.nested, className)}
        >
          <a className={parts.skipLink} href={`#${mainId}`}>
            {skipLabel}
          </a>
          {header}
          <div className={cx(parts.frame, hasSidebar && parts.withSidebar, hasToc && parts.withToc)}>
            {hasSidebar ? (
              <div ref={sidebarRef} id={sidebarId} className={parts.sidebar}>
                {sidebar}
              </div>
            ) : null}
            <main {...mainProps} id={mainId} className={parts.main}>
              {hasToc ? (
                <div className={parts.tocBar}>
                  <TableOfContentsContext.Provider value={BAR}>{toc}</TableOfContentsContext.Provider>
                </div>
              ) : null}
              {children}
            </main>
            {hasToc ? <div className={parts.toc}>{toc}</div> : null}
            {panelPlace}
          </div>
          {footer}
        </Ground>
      </PageFrameContext.Provider>
    </SkipLinkContext.Provider>
  )
}

/** NavDrawer's props, less the list a layout's drawer builds itself. */
export type PageFrameDrawerProps = Omit<NavDrawerProps, 'nav' | 'sections' | 'children' | 'navLabel'>

/** The Nav Drawer showing the layout's sidebar. */
export function PageFrameDrawer(props: PageFrameDrawerProps) {
  const { triggerClassName, ...rest } = props
  const layout = React.useContext(PageFrameContext)
  const inlineTarget = React.useCallback(() => {
    const column = layout?.sidebarRef.current
    return (
      column?.querySelector<HTMLElement>('a[aria-current="page"]') ??
      column?.querySelector<HTMLElement>('a[href]') ??
      null
    )
  }, [layout])
  return (
    <NavDrawer
      {...rest}
      // Outside a layout there is no sidebar to show.
      nav={<>{layout?.sidebar}</>}
      inlineTarget={inlineTarget}
      triggerClassName={cx(frame.drawerTrigger, triggerClassName)}
    />
  )
}
