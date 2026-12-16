'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldDescription, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Stepper, StepperStep } from '@fairgarden/design/navigation/stepper'
import styles from './signup.module.css'

const STEPS = ['About you', 'Contact details', 'Membership', 'Review'] as const

/** A membership application, one step at a time: the steps above, the current step's questions below. */
export function StepperSignup() {
  const [current, setCurrent] = React.useState(1)
  const [name, setName] = React.useState('Maya Ortiz')
  const [email, setEmail] = React.useState('')
  const [level, setLevel] = React.useState('household')
  const legendId = React.useId()

  return (
    <div className={styles.stack}>
      <Stepper
        label="Application steps"
        current={current}
        onStepChange={setCurrent}
        positionLabel={(step, count) => `Step ${step} of ${count}`}
        doneLabel="Done:"
      >
        <StepperStep label={STEPS[0]} />
        <StepperStep label={STEPS[1]} />
        <StepperStep label={STEPS[2]} description="Household or individual" />
        <StepperStep label={STEPS[3]} />
      </Stepper>

      <section className={styles.panel} aria-label={STEPS[current]}>
        {current === 0 ? (
          <Field>
            <FieldLabel>Full name</FieldLabel>
            <Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
          </Field>
        ) : null}
        {current === 1 ? (
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
            <FieldDescription>We send your card and meeting notices here.</FieldDescription>
          </Field>
        ) : null}
        {current === 2 ? (
          <Fieldset>
            <FieldsetLegend id={legendId}>Membership</FieldsetLegend>
            <RadioGroup aria-labelledby={legendId} value={level} onValueChange={(next) => setLevel(next as string)}>
              <Radio value="household">Household, $40 a year</Radio>
              <Radio value="individual">Individual, $25 a year</Radio>
            </RadioGroup>
          </Fieldset>
        ) : null}
        {current === 3 ? (
          <dl className={styles.review}>
            <dt>Name</dt>
            <dd>{name || '—'}</dd>
            <dt>Email</dt>
            <dd>{email || '—'}</dd>
            <dt>Membership</dt>
            <dd>{level === 'household' ? 'Household' : 'Individual'}</dd>
          </dl>
        ) : null}
      </section>

      <div className={styles.actions}>
        <Button size="sm" disabled={current === 0} onClick={() => setCurrent(current - 1)}>
          Back
        </Button>
        {current < STEPS.length - 1 ? (
          <Button variant="solid" size="sm" onClick={() => setCurrent(current + 1)}>
            Next
          </Button>
        ) : (
          <Button variant="solid" size="sm">
            Send application
          </Button>
        )}
      </div>
    </div>
  )
}
