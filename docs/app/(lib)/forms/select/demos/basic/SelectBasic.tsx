import { Select } from '@fairgarden/design/forms/select'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'

const trails = [
  { value: 'ridge', label: 'Ridge Loop' },
  { value: 'marsh', label: 'Marsh Boardwalk' },
  { value: 'orchard', label: 'Orchard Path' },
  { value: 'creek', label: 'Alder Creek' },
  { value: 'meadow', label: 'Meadow Spur' },
]

export function SelectBasic() {
  return (
    <Field name="trail">
      <FieldLabel nativeLabel={false}>Trail</FieldLabel>
      <Select items={trails} placeholder="Pick a trail…" />
    </Field>
  )
}
