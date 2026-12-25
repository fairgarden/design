import { NumberField } from '@fairgarden/design/forms/number-field'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'

export function NumberFieldBasic() {
  return (
    <Field name="tickets">
      <FieldLabel>Tickets</FieldLabel>
      <NumberField
        min={1}
        defaultValue={2}
        decrementLabel="Decrease"
        incrementLabel="Increase"
      />
    </Field>
  )
}
