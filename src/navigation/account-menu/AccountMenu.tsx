'use client'

import * as React from 'react'
import type { Popover as BasePopover } from '@base-ui/react/popover'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { Link, type LinkProps } from '../../actions/link'
import { Avatar, AvatarFallback } from '../../feedback/avatar'
import { Field, FieldLabel } from '../../forms/field'
import { Icon } from '../../foundations/icon'
import { Separator } from '../../foundations/separator'
import { Popover, PopoverPopup, PopoverTrigger, type PopoverProps } from '../../overlays/popover'
import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { followsLink } from '../nav-drawer/followsLink'
import styles from './account-menu.module.css'

/*
 * Account Menu (§11.16) [D217]: who is signed in, from every page, at the
 * Navigation Bar's end. The avatar is the button; it opens a Popover, not a
 * Menu, because it holds links and choices and a menu is for actions alone.
 * The panel names the person, then lists where their things are, then the
 * way out, then how this browser shows the site.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: account-menu.module.css; CVA function `accountMenu` (the trigger).
 * - Axes: `primary`, `secondary` → scales module classes.
 * - Compound variants: none. Defaults: none; color axes: none.
 * - Color fallback: inherits the scope on the trigger; the panel is the
 *   Popover's nested `white` scope (§10.15).
 * - States: the trigger is a `text` Button (§9.2) whose edge is the
 *   avatar's ring, so the outline morph starts and lands on it; hover and
 *   open step the ring to --primary12 (D140's step, as on a linked Avatar);
 *   links and actions own theirs.
 * - Parts: trigger, avatar, panel, who, name, detail, links, item, link,
 *   action, preferences, preference, preferenceLabel.
 * - Scope: the panel is a nested `white` scope (Popover).
 * - Container: none; the panel takes the Popover's widths.
 */
export const accountMenu = cva(styles.trigger, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type AccountMenuVariants = VariantProps<typeof accountMenu>

/** Props for AccountMenu: the Popover's root props, the person, and the panel's contents. */
export type AccountMenuProps = Omit<PopoverProps, 'children'> & {
  /** The trigger's accessible name and the panel's: "Account". */
  label: string
  /** The person, at the head of the panel: "Maya Ortiz". */
  name?: React.ReactNode
  /** A second line under the name: an email address, or a role. */
  detail?: React.ReactNode
  /**
   * The avatar's contents: an `AvatarImage` and its `AvatarFallback`
   * (initials). Default: the person glyph, for someone with no photo.
   */
  avatar?: React.ReactNode
  /** Primary Radix scale: the trigger's ring and the avatar. Never defaulted; omitted, it inherits the scope [D133]. */
  primary?: AccountMenuVariants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: AccountMenuVariants['secondary']
  /** Classes for the trigger. */
  className?: string
  /** `AccountMenuLinks` and `AccountMenuPreferences`, in that order. */
  children?: React.ReactNode
}

/**
 * The signed-in person's menu (§11.16): an avatar button in the Navigation
 * Bar's end slot (`search`), opening a panel with their name, their links,
 * the way out and their preferences. Following a link in it closes it: a
 * client-side router leaves the header, and an open panel with it, as it is.
 */
export function AccountMenu(props: AccountMenuProps) {
  const { label, name, detail, avatar, actionsRef, primary, secondary, className, children, ...rest } = props
  const ownActions = React.useRef<BasePopover.Root.Actions | null>(null)
  const actions = actionsRef ?? ownActions
  return (
    <Popover {...rest} actionsRef={actions}>
      <PopoverTrigger
        variant="text"
        size="sm"
        aria-label={label}
        className={accountMenu({ primary, secondary, className })}
      >
        <Avatar size="sm" className={styles.avatar}>
          {avatar ?? (
            <AvatarFallback>
              <Icon name="person" size="tag" />
            </AvatarFallback>
          )}
        </Avatar>
      </PopoverTrigger>
      <PopoverPopup
        align="end"
        aria-label={label}
        className={styles.panel}
        onClick={(event) => {
          if (followsLink(event)) actions.current?.close()
        }}
      >
        {name != null || detail != null ? (
          <div className={styles.who}>
            {name != null ? (
              <p className={styles.name}>
                <bdi>{name}</bdi>
              </p>
            ) : null}
            {detail != null ? (
              <p className={styles.detail}>
                <bdi>{detail}</bdi>
              </p>
            ) : null}
          </div>
        ) : null}
        {children}
      </PopoverPopup>
    </Popover>
  )
}

/** Props for AccountMenuLinks: `ul` props. */
export type AccountMenuLinksProps = React.ComponentPropsWithRef<'ul'>

/** The person's links and actions, one to a row. */
export function AccountMenuLinks(props: AccountMenuLinksProps) {
  const { className, ...rest } = props
  return <ul {...rest} className={cx(styles.links, className)} />
}

/** Props for AccountMenuLink: Link props (`href`, `render` for a router link). */
export type AccountMenuLinkProps = Omit<LinkProps, 'kind' | 'list'>

/** A link in the menu: a row, pressed anywhere along it. */
export function AccountMenuLink(props: AccountMenuLinkProps) {
  const { className, ...rest } = props
  return (
    <li className={styles.item}>
      <Link {...(rest as LinkProps)} kind="nav" list className={cx(styles.link, className)} />
    </li>
  )
}

/** Props for AccountMenuAction: a form's `action` (sign out posts there), or a press handler. */
export type AccountMenuActionProps = {
  /** Where the action's form posts, e.g. the sign-out endpoint. With it, the action works without JavaScript. */
  action?: string
  /** The form's method. Default `post`. */
  method?: 'post' | 'get'
  /** Called on press, when there is no `action`. */
  onClick?: React.MouseEventHandler<HTMLButtonElement>
  /** The action's words: "Sign out". */
  children: React.ReactNode
  className?: string
}

/** An action among the links ("Sign out"): the same row, a button rather than a link. */
export function AccountMenuAction(props: AccountMenuActionProps) {
  const { action, method = 'post', onClick, children, className } = props
  const button = (
    <Button type={action == null ? 'button' : 'submit'} variant="text" onClick={onClick} className={cx(styles.action, className)}>
      {children}
    </Button>
  )
  return (
    <li className={styles.item}>
      {action == null ? (
        button
      ) : (
        <form method={method} action={action}>
          {button}
        </form>
      )}
    </li>
  )
}

/** Props for AccountMenuPreferences: `div` props. */
export type AccountMenuPreferencesProps = React.ComponentPropsWithRef<'div'>

/** How this browser shows the site (language, theme), under a rule. */
export function AccountMenuPreferences(props: AccountMenuPreferencesProps) {
  const { className, children, ...rest } = props
  return (
    <>
      <Separator />
      <div {...rest} className={cx(styles.preferences, className)}>
        {children}
      </div>
    </>
  )
}

/** Props for AccountMenuPreference: the choice's name and its control. */
export type AccountMenuPreferenceProps = {
  /** What the choice is: "Language". It labels the control. */
  label: React.ReactNode
  /** The control: a Select, a Toggle Group. */
  children: React.ReactNode
  className?: string
}

/** One preference: its name, and the choice at the end of its line, or under it where there is no room. */
export function AccountMenuPreference(props: AccountMenuPreferenceProps) {
  const { label, children, className } = props
  return (
    <Field className={cx(styles.preference, className)}>
      <FieldLabel nativeLabel={false} className={styles.preferenceLabel}>
        {label}
      </FieldLabel>
      {children}
    </Field>
  )
}
