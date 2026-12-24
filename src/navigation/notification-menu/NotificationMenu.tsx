'use client'

import * as React from 'react'
import type { Popover as BasePopover } from '@base-ui/react/popover'
import { cva, type VariantProps } from 'class-variance-authority'

import { Link, type LinkProps } from '../../actions/link'
import { Icon } from '../../foundations/icon'
import { Separator } from '../../foundations/separator'
import { Popover, PopoverPopup, PopoverTrigger, type PopoverProps } from '../../overlays/popover'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { formatInteger } from '../../utils/numerals'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { say, VisuallyHidden, type Words } from '../../utils/words'
import { followsLink } from '../nav-drawer/followsLink'
import styles from './notification-menu.module.css'

/*
 * Notification Menu (§11.17) [D218]: what needs the person's attention,
 * from every page, at the Navigation Bar's end. A bell button with the
 * unread count beside it (never over it) opens a Popover listing the
 * notifications; `NotificationList` is the same list on a page of its own,
 * where a phone goes for the whole inbox. Unread is a weight, a solid dot
 * and a word, never a color alone [D15]. No toast, badge or nudge floats
 * over the page [§1.3.1].
 *
 * Implementation (CSS Modules + CVA)
 * - Module: notification-menu.module.css; CVA function `notificationMenu`
 *   (the trigger).
 * - Axes: `primary`, `secondary` → scales module classes.
 * - Compound variants: none. Defaults: none; color axes: none.
 * - Color fallback: inherits the scope on the trigger; the panel is the
 *   Popover's nested `white` scope (§10.15).
 * - States: the trigger is a `text` Button (§9.2); an item's title link
 *   owns hover and focus, its ring drawn around the row.
 * - Parts: trigger, count, panel, heading, list, item, mark, body, title,
 *   time, text, empty, footer.
 * - Scope: the panel is a nested `white` scope (Popover).
 * - Container: none.
 */
export const notificationMenu = cva(styles.trigger, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type NotificationMenuVariants = VariantProps<typeof notificationMenu>

type NotificationCountProps =
  | {
      /** Unread notifications, shown beside the bell. `0` shows none. */
      count: number | undefined
      /** The count as words, read with the button's name: "3 unread", from a function given the count. */
      countLabel: Words<[count: number]>
    }
  | { count?: undefined; countLabel?: Words<[count: number]> }

/** Props for NotificationMenu: the Popover's root props, the bell's words and count, and the panel's contents. */
export type NotificationMenuProps = Omit<PopoverProps, 'children'> &
  NotificationCountProps & {
    /** The button's accessible name and the panel's: "Notifications". */
    label: string
    /** A visible heading over the list, when the panel needs one. */
    heading?: React.ReactNode
    /** Under the list, after a rule: "Mark all as read", a link to every notification. */
    footer?: React.ReactNode
    /** Primary Radix scale: the bell and the count's edge. Never defaulted; omitted, it inherits the scope [D133]. */
    primary?: NotificationMenuVariants['primary']
    /** Secondary Radix scale: the count's fill. Never defaulted. */
    secondary?: NotificationMenuVariants['secondary']
    /** Classes for the trigger. */
    className?: string
    /** A `NotificationList`, or `NotificationEmpty` when there is nothing. */
    children?: React.ReactNode
  }

/**
 * The notifications bell (§11.17): a button in the Navigation Bar's end
 * slot (`search`) with the unread count beside it, opening the list.
 * Following a notification closes it: a client-side router leaves the
 * header, and an open panel with it, as it is.
 */
export function NotificationMenu(props: NotificationMenuProps) {
  const { label, count, countLabel, heading, footer, actionsRef, primary, secondary, className, children, ...rest } = props
  const ownActions = React.useRef<BasePopover.Root.Actions | null>(null)
  const actions = actionsRef ?? ownActions
  const { locale } = useLocale()
  const unread = count != null && count > 0 ? count : 0
  return (
    <Popover {...rest} actionsRef={actions}>
      <PopoverTrigger variant="text" size="sm" icon="notifications" className={notificationMenu({ primary, secondary, className })}>
        <VisuallyHidden>{label} </VisuallyHidden>
        {unread > 0 ? (
          <>
            <span className={styles.count} aria-hidden="true">
              {formatInteger(unread, locale)}
            </span>
            <VisuallyHidden>{say(countLabel, unread)}</VisuallyHidden>
          </>
        ) : null}
      </PopoverTrigger>
      <PopoverPopup
        align="end"
        aria-label={label}
        className={styles.panel}
        onClick={(event) => {
          if (followsLink(event)) actions.current?.close()
        }}
      >
        {heading != null ? <p className={styles.heading}>{heading}</p> : null}
        {children}
        {footer != null ? (
          <>
            <Separator />
            <div className={styles.footer}>{footer}</div>
          </>
        ) : null}
      </PopoverPopup>
    </Popover>
  )
}

/** Props for NotificationList: `ul` props. */
export type NotificationListProps = React.ComponentPropsWithRef<'ul'>

/** The notifications, newest first: in the menu, or on a page of their own. */
export function NotificationList(props: NotificationListProps) {
  const { className, ...rest } = props
  return <ul {...rest} className={cx(styles.list, className)} />
}

type NotificationUnreadProps =
  | {
      /** Not yet seen: a heavier title, a solid dot, and `unreadLabel` read before the title. */
      unread: boolean | undefined
      /** Read before an unread notification's title, hidden on screen: "Unread:". */
      unreadLabel: React.ReactNode
    }
  | { unread?: false; unreadLabel?: React.ReactNode }

/** Props for NotificationItem: `li` props, its words, and where it leads. */
export type NotificationItemProps = Omit<React.ComponentPropsWithRef<'li'>, 'title'> &
  NotificationUnreadProps & {
    /** What happened, in a line: "Maya Ortiz applied for membership". */
    title: React.ReactNode
    /** When, as the app words it: a `<time>` element, "2 hours ago". */
    time?: React.ReactNode
    /** Where the notification leads; the whole row follows it. */
    href?: string
    /** A router link for the title, e.g. `<NextLink href={href} />`. */
    render?: LinkProps['render']
    /** More detail, under the title. */
    children?: React.ReactNode
  }

/** One notification: a row that leads where its title does. */
export function NotificationItem(props: NotificationItemProps) {
  const { title, time, href, render, unread, unreadLabel, className, children, ...rest } = props
  const words = (
    <>
      {unread ? <VisuallyHidden>{unreadLabel} </VisuallyHidden> : null}
      {title}
    </>
  )
  return (
    <li {...rest} className={cx(styles.item, unread ? styles.unread : undefined, className)}>
      <span className={styles.mark} aria-hidden="true">
        {unread ? <Icon name="circle" size="inline" /> : null}
      </span>
      <div className={styles.body}>
        <p className={styles.title}>
          {href != null || render != null ? (
            <Link href={href} render={render} kind="title" className={styles.link}>
              {words}
            </Link>
          ) : (
            words
          )}
        </p>
        {time != null ? <p className={styles.time}>{time}</p> : null}
        {children != null ? <div className={styles.text}>{children}</div> : null}
      </div>
    </li>
  )
}

/** Props for NotificationEmpty: `p` props. */
export type NotificationEmptyProps = React.ComponentPropsWithRef<'p'>

/** What shows when there is nothing: "You're all caught up." */
export function NotificationEmpty(props: NotificationEmptyProps) {
  const { className, ...rest } = props
  return <p {...rest} className={cx(styles.empty, className)} />
}
