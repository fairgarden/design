'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Accordion, AccordionItem } from '@fairgarden/design/disclosure/accordion'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { CheckboxGroup } from '@fairgarden/design/forms/checkbox-group'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions, FormSummary } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Select } from '@fairgarden/design/forms/select'
import { Switch } from '@fairgarden/design/forms/switch'
import styles from './editor.module.css'

interface Bed {
  id: string
  name: string
}

interface Plot {
  beds: Bed[]
  sun: string
  days: string[]
  share: string
  compost: boolean
  open: boolean
}

const light = [
  { value: 'full', label: 'Full Sun' },
  { value: 'half', label: 'Half Shade' },
  { value: 'shade', label: 'Shade' },
]

interface Answer {
  /** Counts what was done: 0 before anything was. */
  at: number
  plot: Plot
  notes: string
  /** Nothing was saved: there was no work day. */
  missing?: boolean
}

const start: Plot = {
  beds: [
    { id: 'north', name: 'North bed' },
    { id: 'pond', name: 'Pond bed' },
  ],
  sun: 'full',
  days: ['saturday'],
  share: 'alone',
  compost: false,
  open: false,
}

/** Stands in for the server: it keeps what the form posts, and does what the pressed button asks. */
async function edit(was: Answer, answers: FormData): Promise<Answer> {
  await new Promise((resolve) => setTimeout(resolve, 200))
  const intent = String(answers.get('intent') ?? 'save')
  if (intent === 'save' && !answers.has('days')) return { ...was, missing: true }
  return {
    at: was.at + 1,
    notes: String(answers.get('notes') ?? ''),
    plot: {
      beds: was.plot.beds
        .filter(({ id }) => intent !== `remove:${id}`)
        .map(({ id }) => ({ id, name: String(answers.get(`bed:${id}`)) })),
      sun: String(answers.get('sun')),
      days: answers.getAll('days').map(String),
      share: String(answers.get('share')),
      compost: answers.has('compost'),
      open: answers.has('open'),
    },
  }
}

/**
 * A form that keeps what is typed when it cannot be saved, so it sends itself
 * and is reset by the app once it was saved. What was saved comes back to the
 * page a moment after, as it does from a page that is read again.
 */
export function FormEditor() {
  const [answer, send, busy] = React.useActionState(edit, { at: 0, plot: start, notes: '' })
  const [plot, setPlot] = React.useState(start)
  // The rows opened since the last save: a save closes them all.
  const [open, setOpen] = React.useState<{ at: number; rows: string[] }>({ at: 0, rows: [] })
  const rows = open.at === answer.at ? open.rows : []
  const form = React.useRef<HTMLFormElement>(null)

  React.useEffect(() => {
    if (answer.at === 0 || answer.missing) return undefined
    form.current?.reset()
    const later = setTimeout(() => setPlot(answer.plot))
    return () => clearTimeout(later)
  }, [answer])

  return (
    <Form
      ref={form}
      busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        const { submitter } = event.nativeEvent as SubmitEvent
        const answers = new FormData(event.currentTarget, submitter)
        React.startTransition(() => send(answers))
      }}
    >
      {/* The first submit button is the one Enter presses: this one only saves. */}
      <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
      {answer.missing ? (
        <FormSummary
          title="Fix 1 field to continue"
          errors={[{ id: 'form-editor-saturday', message: 'Choose at least one work day.' }]}
        />
      ) : null}
      {answer.plot.beds.map((bed) => (
        <div key={bed.id} className={styles.bed}>
          <Input aria-label={`Name of ${bed.name}`} name={`bed:${bed.id}`} defaultValue={bed.name} />
          <Button type="submit" name="intent" value={`remove:${bed.id}`} variant="text" size="sm">
            Remove {bed.name}
          </Button>
        </div>
      ))}
      {/* What is picked decides more than itself, so it is saved at once, and what follows from it is drawn anew. */}
      <Field name="sun">
        <FieldLabel nativeLabel={false}>Sunlight</FieldLabel>
        <Select
          key={answer.plot.sun}
          items={light}
          defaultValue={answer.plot.sun}
          onValueChange={() => setTimeout(() => form.current?.requestSubmit())}
        />
      </Field>
      <Field>
        <FieldLabel nativeLabel={false}>Work Days</FieldLabel>
        <CheckboxGroup defaultValue={[...plot.days]}>
          <Checkbox id="form-editor-saturday" name="days" value="saturday">
            Saturday
          </Checkbox>
          <Checkbox name="days" value="sunday">
            Sunday
          </Checkbox>
          <Field>
            <FieldLabel>Other Days</FieldLabel>
            <Input multiline name="other" />
          </Field>
        </CheckboxGroup>
      </Field>
      <RadioGroup name="share" aria-label="Sharing" defaultValue={plot.share}>
        <Radio value="alone">I keep the plot alone</Radio>
        <Radio value="shared">I share it</Radio>
      </RadioGroup>
      <Checkbox name="compost" defaultChecked={plot.compost}>
        Send compost
      </Checkbox>
      <Switch name="open" defaultChecked={plot.open} stateLabels={{ on: 'On', off: 'Off' }}>
        Open to visitors
      </Switch>
      <Accordion value={rows} onValueChange={(next) => setOpen({ at: answer.at, rows: next as string[] })}>
        <AccordionItem value="notes" title="Notes" description={answer.notes || 'None yet'}>
          <Input aria-label="Notes" name="notes" />
        </AccordionItem>
      </Accordion>
      <p className={styles.saved} role="status">
        Saved {answer.at} {answer.at === 1 ? 'time' : 'times'}
      </p>
      <FormActions>
        <Button type="submit" variant="solid" size="lg" aria-busy={busy || undefined}>
          {busy ? 'Saving…' : 'Save'}
        </Button>
      </FormActions>
    </Form>
  )
}
