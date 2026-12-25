'use client'

import * as React from 'react'
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import { cva, type VariantProps } from 'class-variance-authority'

import { resolveClassName } from '../../utils/className'
import {
  OVERLAY_COLLISION_PADDING,
  OVERLAY_SIDE_OFFSET,
  OverlayScope,
  overlayAttributes,
  overlayScales,
} from '../../utils/overlay'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { TOOLTIP_DELAY_MS } from '../../utils/tokens'
import styles from './tooltip.module.css'

/*
 * Tooltip (§10.16): names an icon-only control, and nothing else. What
 * explains something opens on a press, in a Popover (PopoverTrigger `hint`
 * and `term`).
 *
 * Implementation (CSS Modules + CVA)
 * - Module: tooltip.module.css; CVA function `tooltip` (the popup).
 * - Axes: popup `primary`, `secondary` → scales module classes, applied
 *   inside the popup's scope (`secondary` unused).
 * - Compound variants: none.
 * - Defaults: color axes: none.
 * - Color fallback: the popup takes the overlay scope preset's defaults.
 * - States: popup `data-open` / `data-closed` → appears instantly, never by
 *   fade [D91]; `data-side`, `data-align` → placement; `data-instant` → no
 *   delay between neighbors in one Provider.
 * - Parts: base (the popup), text, positioner (its layer). No arrow by
 *   default.
 * - Scope: `base` renders in its Base UI Portal and declares the overlay
 *   scope (`white`, `page` scheme), which follows the root mode; it writes
 *   no `data-theme`, and its edge is the [D92] overlay frame, never
 *   --role-rule [D139, D156].
 * - Container: none; inherits its context.
 */
export const tooltip = cva(styles.base, {
  variants: {
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type TooltipVariants = VariantProps<typeof tooltip>

/** The open delay, mirroring `--fgd-delay-tooltip` (500 ms). */
export { TOOLTIP_DELAY_MS }

/** The open delay a TooltipProvider sets for the triggers inside it. */
const TooltipDelayContext = React.createContext<number | undefined>(undefined)

/** Props for TooltipProvider: Base UI Tooltip Provider props. */
export type TooltipProviderProps = BaseTooltip.Provider.Props

/**
 * Shares the open delay across a group of triggers, such as a toolbar: the
 * first tooltip opens after `--fgd-delay-tooltip` (500 ms), its neighbors
 * open at once while one is showing.
 */
export function TooltipProvider({ delay = TOOLTIP_DELAY_MS, ...rest }: TooltipProviderProps) {
  return (
    <TooltipDelayContext.Provider value={delay}>
      <BaseTooltip.Provider delay={delay} {...rest} />
    </TooltipDelayContext.Provider>
  )
}

/** Props for Tooltip: Base UI Tooltip Root props. */
export type TooltipProps<Payload = unknown> = BaseTooltip.Root.Props<Payload>

/**
 * One tooltip: a `TooltipTrigger` and a `TooltipPopup`. It opens on hover
 * after 500 ms and on keyboard focus, appears instantly, stays open while the
 * pointer moves onto it, and Esc dismisses it without moving focus. Touch
 * screens never show it, so the trigger must make sense without it. It never
 * prints.
 */
export function Tooltip<Payload = unknown>(props: TooltipProps<Payload>) {
  return <BaseTooltip.Root<Payload> {...props} />
}

/** Ties triggers anywhere on the page to one tooltip: see `createTooltipHandle`. */
export type TooltipHandle<Payload = unknown> = BaseTooltip.Handle<Payload>

/**
 * One tooltip for many triggers, such as a button beside each paragraph of a
 * long text. Give the handle to the one `Tooltip` and to each
 * `TooltipTrigger`, wherever it is, with its own `payload`; the Tooltip's
 * children, as a function, say the words from it. Make it once, outside a
 * component, in a client module.
 */
export function createTooltipHandle<Payload = unknown>(): TooltipHandle<Payload> {
  return BaseTooltip.createHandle<Payload>()
}

/** Props for TooltipTrigger: Base UI Tooltip Trigger props. */
export type TooltipTriggerProps<Payload = unknown> = BaseTooltip.Trigger.Props<Payload>

/**
 * The control the tooltip names, passed as `render`, such as
 * `render={<Button iconOnly icon="search">Search</Button>}`. The popup's
 * text is the control's accessible name.
 */
export function TooltipTrigger<Payload = unknown>(props: TooltipTriggerProps<Payload>) {
  const { delay, ...rest } = props
  const providerDelay = React.useContext(TooltipDelayContext)
  return <BaseTooltip.Trigger<Payload> {...rest} delay={delay ?? providerDelay ?? TOOLTIP_DELAY_MS} />
}

/** Props for TooltipPopup: Base UI Tooltip Popup props plus placement and the color axes. */
export type TooltipPopupProps = BaseTooltip.Popup.Props &
  Pick<BaseTooltip.Positioner.Props, 'side' | 'align'> & {
    /**
     * Primary Radix scale inside the popup's scope: face, edge, and text.
     * Omitted, the overlay scope's default applies; the popup never inherits
     * the trigger's scales.
     */
    primary?: TooltipVariants['primary']
    /** Secondary Radix scale inside the popup's scope; no part uses it. */
    secondary?: TooltipVariants['secondary']
    /** Props for the Base UI Portal, such as `container`. */
    portalProps?: Omit<BaseTooltip.Portal.Props, 'children'>
  }

/**
 * The popup: one short line of `typeCaption` (three at most), at most
 * `--fgd-size-tooltip` (280 px) wide, on the overlay scope's `--primary1` face inside a
 * `--border-size-2` `--primary12` frame with `--radius-1`. It sits
 * `--size-px-2` from the trigger (`side`, default `top`) and flips or shifts
 * to stay inside the viewport.
 */
export function TooltipPopup(props: TooltipPopupProps) {
  const {
    side = 'top',
    align = 'center',
    primary,
    secondary,
    portalProps,
    className,
    children,
    ...rest
  } = props

  const variants = overlayScales(primary, secondary)
  const resolvedClassName = resolveClassName(className, (extra) =>
    tooltip({ ...variants, className: extra })
  )

  return (
    <BaseTooltip.Portal {...portalProps}>
      <BaseTooltip.Positioner
        className={styles.positioner}
        side={side}
        align={align}
        sideOffset={OVERLAY_SIDE_OFFSET}
        collisionPadding={OVERLAY_COLLISION_PADDING}
      >
        <OverlayScope>
          <BaseTooltip.Popup {...rest} {...overlayAttributes} className={resolvedClassName}>
            <span className={styles.text}>{children}</span>
          </BaseTooltip.Popup>
        </OverlayScope>
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  )
}
