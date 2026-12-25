import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Input } from '@fairgarden/design/forms/input'

export function FieldsetBasic() {
  return (
    <Fieldset>
      <FieldsetLegend>Contact</FieldsetLegend>
      <Field name="email">
        <FieldLabel>Email Address</FieldLabel>
        <Input type="email" />
      </Field>
      <Field name="phone">
        <FieldLabel>Phone Number</FieldLabel>
        <Input type="tel" />
      </Field>
    </Fieldset>
  )
}
