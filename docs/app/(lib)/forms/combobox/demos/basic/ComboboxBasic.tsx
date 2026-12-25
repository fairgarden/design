'use client'

import { Combobox } from '@fairgarden/design/forms/combobox'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'

const species = [
  { value: 'heron', label: 'Great Blue Heron' },
  { value: 'egret', label: 'Great Egret' },
  { value: 'kingfisher', label: 'Belted Kingfisher' },
]

export function ComboboxBasic() {
  return (
    <Field name="species">
      <FieldLabel nativeLabel={false}>Species</FieldLabel>
      <Combobox
        items={species}
        clearLabel="Clear"
        triggerLabel="Show species"
        emptyText={(query) => `No matches for “${query}”`}
      />
    </Field>
  )
}
