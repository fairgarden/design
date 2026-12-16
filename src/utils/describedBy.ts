import * as React from 'react'

/** The naming props a control may already carry. */
interface Named {
  'aria-label'?: string
  'aria-labelledby'?: string
  'aria-describedby'?: string
}

/**
 * The words of a control inside its own <label> (Checkbox, Radio, Switch)
 * that has help text. The <label> would name the control with all of its
 * text, help text included, so the control is named by its label's span
 * alone (and a ledger row's value), and described by the help text, which
 * stays in the page for a screen reader to reach. Without help text the
 * <label> names the control as ever, and a name the caller gives wins.
 * Returns the ids to put on those spans and the control's attributes.
 */
export function useLabelParts(props: Named, has: { label: boolean; value?: boolean; description: boolean }) {
  const labelId = React.useId()
  const valueId = React.useId()
  const descriptionId = React.useId()
  const ownName = props['aria-label'] != null || props['aria-labelledby'] != null
  const labelledBy =
    has.description && has.label && !ownName ? [labelId, has.value ? valueId : null].filter(Boolean).join(' ') : props['aria-labelledby']
  const describedBy = [props['aria-describedby'], has.description ? descriptionId : null].filter(Boolean).join(' ') || undefined
  return { labelId, valueId, descriptionId, labelledBy, describedBy }
}
