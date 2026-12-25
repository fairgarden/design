import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Select } from '@fairgarden/design/forms/select'

const sorts = [
  { value: 'name', label: 'Name' },
  { value: 'distance', label: 'Distance' },
]

export function OutlineMorphBasic() {
  return (
    <Field name="sort">
      <FieldLabel nativeLabel={false}>Sort By</FieldLabel>
      <Select items={sorts} defaultValue="name" />
    </Field>
  )
}
