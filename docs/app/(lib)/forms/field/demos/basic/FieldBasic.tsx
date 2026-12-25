import {
  Field,
  FieldDescription,
  FieldLabel,
} from '@fairgarden/design/forms/field'
import { Input } from '@fairgarden/design/forms/input'

export function FieldBasic() {
  return (
    <Field name="email">
      <FieldLabel>Email Address</FieldLabel>
      <Input type="email" />
      <FieldDescription>We send meeting notices here.</FieldDescription>
    </Field>
  )
}
