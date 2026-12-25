import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Input } from '@fairgarden/design/forms/input'
import { Button } from '@fairgarden/design/actions/button'

export function FormBasic() {
  return (
    <Form>
      <Field name="email">
        <FieldLabel>Email Address</FieldLabel>
        <Input type="email" autoComplete="email" required />
        <FieldError>Enter an email address, such as name@example.org.</FieldError>
      </Field>
      <FormActions>
        <Button type="submit" variant="solid">
          Join the Garden
        </Button>
      </FormActions>
    </Form>
  )
}
