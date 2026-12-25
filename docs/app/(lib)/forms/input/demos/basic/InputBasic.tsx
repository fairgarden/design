import { Input } from '@fairgarden/design/forms/input'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'

export function InputBasic() {
  return (
    <Field name="email">
      <FieldLabel>Email Address</FieldLabel>
      <Input type="email" />
    </Field>
  )
}
