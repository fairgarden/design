import * as React from 'react'

/**
 * A control's description inside its own <label> (Checkbox, Radio, Switch):
 * the label's text is the control's name, so the description is hidden from
 * that name (`aria-hidden`) and named its description instead
 * (`aria-describedby`, which reads an element it points to even when it is
 * hidden). Returns the id for the description and the control's
 * `aria-describedby`, joined to any the caller passed.
 */
export function useDescribedBy(described: boolean, own: string | undefined): { id: string; describedBy: string | undefined } {
  const id = React.useId()
  const ids = [own, described ? id : undefined].filter(Boolean).join(' ')
  return { id, describedBy: ids === '' ? undefined : ids }
}
