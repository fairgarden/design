'use client'

import * as React from 'react'

import { cx } from './className'
import { secondaryScaleVariants } from './scales'
import { useScopeAttributes } from './scope'
import { StatusGlyph, statusScales, type Status } from './StatusGlyph'
import styles from './status-mark.module.css'

/** Props for StatusMark: the status, its accessible name, and a class for its host's placement. */
export interface StatusMarkProps {
  status: Status
  /** The glyph's name, when no word beside it names the status. Default: none, as the word does. */
  label?: string | null
  className?: string
}

/**
 * A §1.5.4 status glyph beside its word, in its status scale: ● with a check
 * in green, ▲ with ! in amber, ◆ with × in red, ○ with i in indigo, at the
 * inline tier (16 px). The word carries the meaning, the shape makes it
 * scannable in black and white, and the color is redundant [D15, D58].
 */
export function StatusMark({ status, label = null, className }: StatusMarkProps) {
  const scope = useScopeAttributes()
  return (
    <StatusGlyph
      {...scope}
      status={status}
      label={label}
      className={cx(styles.mark, secondaryScaleVariants[statusScales[status]], className)}
    />
  )
}
