'use client'

import { Autocomplete } from '@fairgarden/design/forms/autocomplete'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'

const streets = [
  { value: '12 Marsh Lane' },
  { value: '14 Marsh Lane' },
  { value: '3 Heron Close' },
]

export function AutocompleteBasic() {
  return (
    <Field name="street">
      <FieldLabel>Street Address</FieldLabel>
      <Autocomplete
        items={streets}
        placeholder="Start with the number…"
        clearLabel="Clear"
        emptyText={(query) => `No matches for “${query}”`}
      />
    </Field>
  )
}
