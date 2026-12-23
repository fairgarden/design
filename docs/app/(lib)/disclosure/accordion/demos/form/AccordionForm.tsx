'use client'

import { Button } from '@fairgarden/design/actions/button'
import { Accordion, AccordionItem } from '@fairgarden/design/disclosure/accordion'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'

/**
 * A form in rows: each title has a line under it that says what the row
 * holds, and a closed row opens by itself when a field inside it fails.
 */
export function AccordionForm() {
  return (
    <Form onFormSubmit={() => undefined}>
      <Accordion>
        <AccordionItem value="name" title="Garden name" description="Riverside Garden">
          <Field name="garden">
            <FieldLabel>Garden Name</FieldLabel>
            <Input required defaultValue="Riverside Garden" />
            <FieldError match="valueMissing">Enter the garden’s name.</FieldError>
          </Field>
        </AccordionItem>
        <AccordionItem value="contact" title="Contact" description="No email address yet">
          <Field name="email">
            <FieldLabel>Email Address</FieldLabel>
            <Input type="email" required autoComplete="off" />
            <FieldError match="valueMissing">Enter an email address.</FieldError>
          </Field>
        </AccordionItem>
        <AccordionItem value="dues" title="Dues" description="Not decided">
          <Field
            name="dues"
            validate={(value) => (Number(value) > 100 ? 'Dues are at most $100 a year.' : null)}
          >
            <FieldLabel>Dues a Year</FieldLabel>
            <Input prefix="$" inputMode="numeric" chars={6} defaultValue="250" />
            <FieldError />
          </Field>
        </AccordionItem>
      </Accordion>
      <FormActions>
        <Button type="submit" size="lg">
          Save Garden
        </Button>
      </FormActions>
    </Form>
  )
}
