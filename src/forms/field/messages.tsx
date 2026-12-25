'use client'

import * as React from 'react'
import { Field as BaseField } from '@base-ui/react/field'

import { dangerScale, FieldError } from './Field'

/*
 * The error messages of a field that draws its own parts (Currency Field,
 * Date Field, Address Field, the comment box). Not exported from any index.
 */

/**
 * The error state of a text control whose words a server refused. Not the
 * Field's `invalid`: a `Form` won't be sent again over a field that has that,
 * and only the server can say it no longer holds.
 */
export const refusedControl = { 'aria-invalid': true, 'data-invalid': '', secondary: dangerScale } as const

/** Whether a prop holds an error to show. */
export const hasError = (error: React.ReactNode) => error != null && error !== false && error !== ''

/** The words a field may say under its box. */
export interface FieldMessagesProps {
  /** What the app says is wrong. Shown for as long as it is there, in place of the field's own. */
  error?: React.ReactNode
  /** For a required field left empty. */
  emptyError?: React.ReactNode
  /** For everything else the field's own check finds. */
  limitError?: React.ReactNode
  /** The app's message's id, for a control Base UI doesn't describe by itself. */
  id?: string
}

/** One message at a time: the app's, else the words for what the field's check found, else what a `Form` has in its `errors` for it. */
export function FieldMessages({ error, emptyError, limitError, id }: FieldMessagesProps) {
  if (hasError(error)) {
    return (
      <FieldError match id={id}>
        {error}
      </FieldError>
    )
  }
  return (
    <BaseField.Validity>
      {({ validity: { valid: _valid, valueMissing, ...others } }) => {
        const found = valueMissing || Object.values(others).some(Boolean)
        const words = valueMissing ? emptyError : limitError
        if (!found) return <FieldError />
        return hasError(words) ? <FieldError>{words}</FieldError> : null
      }}
    </BaseField.Validity>
  )
}
