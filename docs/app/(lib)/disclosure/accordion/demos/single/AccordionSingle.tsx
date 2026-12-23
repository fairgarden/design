'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Accordion, AccordionItem } from '@fairgarden/design/disclosure/accordion'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions, FormSummary } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'

const missing = { email: 'Enter an email address.', phone: 'Enter a phone number.' }

/**
 * A form in an accordion that keeps one row open: the row of the first failing
 * field opens, and the summary opens the row of any other.
 */
export function AccordionSingle() {
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const failing = Object.entries(errors)

  /** Stands in for the server: it answers with what is missing. */
  const send = (values: Record<string, unknown>) => {
    setErrors(Object.fromEntries(Object.entries(missing).filter(([name]) => !values[name])))
  }

  return (
    <Form errors={errors} onFormSubmit={send}>
      {failing.length > 0 ? (
        <FormSummary
          title={failing.length === 1 ? 'Fix 1 field to continue' : `Fix ${failing.length} fields to continue`}
          errors={failing.map(([name, message]) => ({ id: `accordion-single-${name}`, message }))}
        />
      ) : null}
      <Accordion multiple={false}>
        <AccordionItem value="rules" title="Garden rules">
          <Field name="rules">
            <Checkbox required>I have read the garden’s rules</Checkbox>
            <FieldError match="valueMissing">Tick this once you have read them.</FieldError>
          </Field>
        </AccordionItem>
        <AccordionItem value="plot" title="Plot">
          <Field name="plot">
            <RadioGroup required aria-label="Plot">
              <Radio value="sun">In full sun</Radio>
              <Radio value="shade">In the shade</Radio>
            </RadioGroup>
            <FieldError match="valueMissing">Choose a plot.</FieldError>
          </Field>
        </AccordionItem>
        <AccordionItem value="email" title="Email">
          <Field name="email">
            <FieldLabel>Email Address</FieldLabel>
            <Input id="accordion-single-email" type="email" autoComplete="off" />
            <FieldError />
          </Field>
        </AccordionItem>
        <AccordionItem value="phone" title="Phone">
          <Field name="phone">
            <FieldLabel>Phone Number</FieldLabel>
            <Input id="accordion-single-phone" type="tel" autoComplete="off" />
            <FieldError />
          </Field>
        </AccordionItem>
      </Accordion>
      <FormActions>
        <Button type="submit" variant="solid" size="lg">
          Join the Garden
        </Button>
      </FormActions>
    </Form>
  )
}
