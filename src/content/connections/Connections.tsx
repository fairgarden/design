'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cx } from '../../utils/className'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import type { Status } from '../../utils/StatusGlyph'
import { StatusMark } from '../../utils/StatusMark'
import styles from './connections.module.css'

/*
 * Connections (§12.28) [D237]: the services an organization's apps work
 * with (a payment processor, a mailing list, a calendar) and where each
 * stands: connected, needing attention, or not connected, each a §1.5.4
 * status glyph with its word, never a color alone. Each row names the
 * service, says when it last worked, and holds its actions (Connect,
 * Reconnect, Disconnect).
 *
 * Implementation (CSS Modules + CVA)
 * - Module: connections.module.css; CVA function `connections`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; the actions own theirs.
 * - Parts: base, item, logo, main, name, state, detail, actions.
 * - Container: `base` (the list); a row's actions drop under it below 480 px of it.
 */
export const connections = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof connections>

/** Where a connection stands. */
export type ConnectionStatus = 'connected' | 'attention' | 'disconnected'

const glyph: Record<ConnectionStatus, Status> = { connected: 'success', attention: 'warning', disconnected: 'info' }

/** Props for Connections: `ul` props and the color axes. */
export type ConnectionsProps = React.ComponentPropsWithRef<'ul'> & {
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale. Never defaulted. */
  secondary?: Variants['secondary']
}

/** The services connected, one to a row (§12.28). */
export function Connections(props: ConnectionsProps) {
  const { primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  return <ul {...rest} {...scope} className={connections({ primary, secondary, className })} />
}

/** Props for Connection: the service, its status and its words, and what to do. */
export type ConnectionProps = {
  /** The service's name. */
  name: React.ReactNode
  /** Its mark. */
  logo?: React.ReactNode
  /** Where it stands. */
  status: ConnectionStatus
  /** The status in words, beside its glyph: "Connected". */
  statusLabel: React.ReactNode
  /** More about it: "Last synced 5 minutes ago", what needs attention. */
  detail?: React.ReactNode
  /** What to do: Buttons. */
  actions?: React.ReactNode
  /** The name's heading level. Default 3. */
  headingLevel?: 2 | 3 | 4
  className?: string
}

/** One service and where it stands (§12.28). */
export function Connection(props: ConnectionProps) {
  const { name, logo, status, statusLabel, detail, actions, headingLevel = 3, className } = props
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'
  return (
    <li className={cx(styles.item, className)} data-status={status}>
      {logo != null ? <span className={styles.logo}>{logo}</span> : null}
      <div className={styles.main}>
        <Heading className={styles.name}>{name}</Heading>
        <p className={styles.state}>
          <StatusMark status={glyph[status]} />
          {statusLabel}
        </p>
        {detail != null ? <p className={styles.detail}>{detail}</p> : null}
      </div>
      {actions != null ? <div className={styles.actions}>{actions}</div> : null}
    </li>
  )
}
