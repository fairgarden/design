'use client'

import * as React from 'react'
import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { cva, type VariantProps } from 'class-variance-authority'

import {
  primaryScaleVariants,
  secondaryScaleVariants,
} from '../../utils/scales'
import { KeepFocus, useFormReset } from '../form/useFormReset'
import { BrowserFirst, useBrowserFirst, type DrawnState } from '../../utils/BrowserFirst'
import { useLabelParts } from '../../utils/labelParts'
import { useScopeAttributes } from '../../utils/scope'
import { useReleaseMark } from '../../utils/useReleaseMark'

import styles from './switch.module.css'

/*
 * Switch (§10.9).
 *
 * Implementation (CSS Modules + CVA)
 * - Module: switch.module.css; CVA function `switchRoot` (`switch` is a
 *   reserved word).
 * - Axes: `kind` → row | inline (label left, switch right, hairline row
 *   rule; switch then label) [D155]; `primary`, `secondary` → scales
 *   module classes.
 * - Compound variants: none.
 * - Defaults: kind row; color axes none [D133].
 * - Color fallback: inherits the scope; its secondary drives the on state
 *   through the --role-select aliases.
 * - States: data-checked → track fill --role-select, edge --border-size-2-25
 *   --role-select-edge, thumb a --role-select-mark disc at the end;
 *   :hover (not disabled, read-only or busy) [D181] → off track fill
 *   --role-soft-hover (--primary3 where soft fills apply), on track fill
 *   --role-select-hover, edges and thumb unchanged, label the bare-text
 *   underline; :active → the look the press brings (`data-released`)
 *   [D271]; :focus-visible on the track → ring; data-disabled →
 *   dotted track, --role-muted ring; data-readonly → rest roles, no hover;
 *   aria-busy (from the consumer, as on Button) → state word "Saving…",
 *   read-only (inert), rest roles.
 * - Parts: base (the row, a <label>), track (Switch.Root), thumb, label,
 *   state, description, and edge / edgeLine (the disabled dotted track).
 * - Scope: none.
 * - Container: none; inherits its context. A settings list's wrapper, not
 *   the Switch, is the `settings-list` container [D163].
 */
export const switchRoot = cva(styles.base, {
  variants: {
    kind: {
      row: styles.row,
      inline: styles.inline,
    },
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
  defaultVariants: {
    kind: 'row',
  },
})

type SwitchVariants = VariantProps<typeof switchRoot>

/** The state words shown beside the track. */
export interface SwitchStateLabels {
  /** Shown while on: "On". */
  on: React.ReactNode
  /** Shown while off: "Off". */
  off: React.ReactNode
}

/**
 * Props for Switch: Base UI Switch.Root props (on the track) plus the
 * kind, color axes, and the row's content. `className` goes on the row.
 */
export type SwitchProps = Omit<BaseSwitch.Root.Props, 'className' | 'children'> & {
  /**
   * `row` (default): label left, switch right, the row a hit target with a
   * hairline rule. `inline`: switch, state word, then label.
   */
  kind?: SwitchVariants['kind']
  /**
   * Primary Radix scale: the off track and thumb, label, and state word.
   * Never defaulted; omitted, it inherits the scope.
   */
  primary?: SwitchVariants['primary']
  /**
   * Secondary Radix scale: the on track's fill and edge and the on thumb,
   * through --role-select. Omitted, it inherits the scope.
   */
  secondary?: SwitchVariants['secondary']
  /** Class for the row (the `base` part). */
  className?: string
  /** The label: name the setting, not the action, in title case. */
  children?: React.ReactNode
  /** Optional helper text under the label, in sentence case. */
  description?: React.ReactNode
  /** The state words beside the track: "On" and "Off". Set in `typeLabel` caps. */
  stateLabels: SwitchStateLabels
  /** The state word while `aria-busy` is set: "Saving…". Omitted, the state's own word stays. */
  busyLabel?: React.ReactNode
}

/**
 * A Base UI Switch for a setting that takes effect the moment it flips.
 * Off → on changes position, thumb shape (ring → disc), edge weight and
 * fill, so state is never fill alone. While the change is saving,
 * pass `aria-busy`: the state word reads `busyLabel` and the switch is
 * inert; on failure revert `checked` and explain in a toast.
 */
export function Switch(props: SwitchProps) {
  const {
    kind,
    primary,
    secondary,
    className,
    children,
    description,
    stateLabels,
    busyLabel,
    checked: checkedProp,
    defaultChecked,
    onCheckedChange,
    readOnly,
    ...rest
  } = props

  const scope = useScopeAttributes()
  // A press looks toward the state it brings; the mark tells the module it is over [D271].
  useReleaseMark()
  const busy = rest['aria-busy'] === true || rest['aria-busy'] === 'true'
  const words = useLabelParts(rest, { label: children != null, description: description != null })

  // The state word needs the value, so the switch is always controlled
  // underneath; an uncontrolled caller keeps `defaultChecked` semantics. What
  // it was set to counts until its form is reset; then the default does again.
  const start = useFormReset<HTMLLabelElement, boolean>(defaultChecked ?? false)
  const browserFirst = useBrowserFirst(start.ref, { atOnce: true })
  const [chosen, setChosen] = React.useState<{ key: number; checked: boolean } | null>(null)
  const isControlled = checkedProp !== undefined
  const checked = isControlled ? checkedProp : chosen?.key === start.key ? chosen.checked : start.from

  const handleCheckedChange: NonNullable<BaseSwitch.Root.Props['onCheckedChange']> = (
    next,
    details
  ) => {
    onCheckedChange?.(next, details)
    if (isControlled || details.isCanceled) return
    setChosen({ key: start.key, checked: next })
    start.touch()
  }

  const state = checked ? stateLabels.on : stateLabels.off
  const word = busy ? (busyLabel ?? state) : state
  const names = { 'aria-labelledby': words.labelledBy, 'aria-describedby': words.describedBy }
  const edge = (
    <svg className={styles.edge} aria-hidden="true" focusable="false">
      <rect className={styles.edgeLine} width="100%" height="100%" />
    </svg>
  )

  return (
    <KeepFocus drawn={start.key} within={start.ref}>
      <label {...scope} ref={start.ref} className={switchRoot({ kind, primary, secondary, className })}>
        {children == null ? null : (
          <span id={words.labelId} className={styles.label}>
            {children}
          </span>
        )}
        <span className={styles.state} aria-hidden="true">
          {word}
        </span>
        {browserFirst ? (
          <BrowserFirst
            type="checkbox"
            role="switch"
            given={{ ...rest, ...names, readOnly: readOnly || busy }}
            checked={checked}
            className={styles.track}
            inputClassName={styles.own}
          >
            {(drawn: DrawnState) => (
              <>
                <span {...drawn} className={styles.thumb} />
                {edge}
              </>
            )}
          </BrowserFirst>
        ) : (
          <BaseSwitch.Root
            key={start.key}
            {...rest}
            {...names}
            checked={checked}
            onCheckedChange={handleCheckedChange}
            readOnly={readOnly || busy}
            className={styles.track}
          >
            <BaseSwitch.Thumb className={styles.thumb} />
            {edge}
          </BaseSwitch.Root>
        )}
        {description == null ? null : (
          <span id={words.descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </label>
    </KeepFocus>
  )
}
