'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { CheckboxGroup } from '@fairgarden/design/forms/checkbox-group'
import { Field } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Switch } from '@fairgarden/design/forms/switch'
import styles from './action.module.css'

interface Saved {
  days: string[]
  tools: string
  newsletter: boolean
  reminders: boolean
}

/** Stands in for the server: it takes a moment, and answers with what it stored. */
async function save(_: Saved, answers: FormData): Promise<Saved> {
  await new Promise((resolve) => setTimeout(resolve, 600))
  return {
    days: answers.getAll('days').map(String),
    tools: String(answers.get('tools')),
    newsletter: answers.has('newsletter'),
    reminders: answers.has('reminders'),
  }
}

/** A form saved by an action: React resets it, and each saved answer is its control's new default. */
export function FormAction() {
  const [saved, action, busy] = React.useActionState(save, {
    days: ['saturday'],
    tools: 'own',
    newsletter: false,
    reminders: false,
  })

  return (
    <Form action={action} busy={busy}>
      <Fieldset>
        <FieldsetLegend>Work Days</FieldsetLegend>
        <Field name="days">
          <CheckboxGroup defaultValue={saved.days}>
            <Checkbox value="saturday">Saturday</Checkbox>
            <Checkbox value="sunday">Sunday</Checkbox>
          </CheckboxGroup>
        </Field>
      </Fieldset>
      <Fieldset>
        <FieldsetLegend>Tools</FieldsetLegend>
        <Field name="tools">
          <RadioGroup defaultValue={saved.tools}>
            <Radio value="own">I bring my own</Radio>
            <Radio value="borrow">I borrow from the shed</Radio>
          </RadioGroup>
        </Field>
      </Fieldset>
      <Field name="newsletter">
        <Checkbox defaultChecked={saved.newsletter}>Send me the newsletter</Checkbox>
      </Field>
      <Field name="reminders">
        <Switch defaultChecked={saved.reminders} stateLabels={{ on: 'On', off: 'Off' }}>
          Reminders
        </Switch>
      </Field>
      <p className={styles.saved} role="status">
        Saved: {[...saved.days, saved.tools, saved.newsletter && 'newsletter', saved.reminders && 'reminders'].filter(Boolean).join(', ')}
      </p>
      <FormActions>
        <Button type="submit" variant="solid" size="lg" aria-busy={busy || undefined}>
          {busy ? 'Saving…' : 'Save'}
        </Button>
      </FormActions>
    </Form>
  )
}
