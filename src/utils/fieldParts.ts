import * as React from 'react'

/*
 * Internal: what a Field, a Fieldset, and a group say of the controls in
 * them, for a control that is the browser's own until the page has its script
 * (BrowserFirst) and so isn't told by Base UI. Not exported from any index.
 */

export interface FieldParts {
  /** The name the Field posts under. It wins over the control's own, as with Base UI. */
  name?: string
  disabled?: boolean
  invalid?: boolean
}

export const FieldPartsContext = React.createContext<FieldParts>({})
FieldPartsContext.displayName = 'FieldPartsContext'

/** Whether the nearest Fieldset is disabled, which a Field in it is then too. */
export const FieldsetDisabledContext = React.createContext(false)
FieldsetDisabledContext.displayName = 'FieldsetDisabledContext'

/** What a RadioGroup says of the radios in it. */
export interface RadioGroupState {
  value: unknown
  name?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  form?: string
}

export const RadioGroupStateContext = React.createContext<RadioGroupState | null>(null)
RadioGroupStateContext.displayName = 'RadioGroupStateContext'

/** What a CheckboxGroup says of the checkboxes in it. */
export interface CheckboxGroupState {
  value: readonly string[]
  allValues?: readonly string[]
  disabled?: boolean
}

export const CheckboxGroupStateContext = React.createContext<CheckboxGroupState | null>(null)
CheckboxGroupStateContext.displayName = 'CheckboxGroupStateContext'
