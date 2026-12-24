'use client'

import { Button } from '@fairgarden/design/actions/button'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { CheckboxGroup } from '@fairgarden/design/forms/checkbox-group'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Switch } from '@fairgarden/design/forms/switch'

/** A form that starts again: each control returns to its default, as its hidden input does. */
export function FormReset() {
  return (
    <Form onSubmit={(event) => event.preventDefault()}>
      <Field name="plot">
        <FieldLabel>Plot</FieldLabel>
        <Input defaultValue="North 4" chars={12} />
      </Field>
      <Fieldset>
        <FieldsetLegend>Work Days</FieldsetLegend>
        <Field name="days">
          <CheckboxGroup defaultValue={['saturday']}>
            <Checkbox value="saturday">Saturday</Checkbox>
            <Checkbox value="sunday">Sunday</Checkbox>
          </CheckboxGroup>
        </Field>
      </Fieldset>
      <Fieldset>
        <FieldsetLegend>Tools</FieldsetLegend>
        <Field name="tools">
          <RadioGroup defaultValue="own">
            <Radio value="own">I bring my own</Radio>
            <Radio value="borrow">I borrow from the shed</Radio>
          </RadioGroup>
        </Field>
      </Fieldset>
      <Field name="reminders">
        <Switch stateLabels={{ on: 'On', off: 'Off' }}>Reminders</Switch>
      </Field>
      <FormActions>
        <Button type="reset" size="lg">
          Start Again
        </Button>
        <Button type="submit" variant="solid" size="lg">
          Save
        </Button>
      </FormActions>
    </Form>
  )
}
