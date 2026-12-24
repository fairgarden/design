'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Accordion, AccordionItem } from '@fairgarden/design/disclosure/accordion'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'

const required = (label: string) => (
  <Field name={label}>
    <FieldLabel>{label}</FieldLabel>
    <Input required autoComplete="off" />
  </Field>
)

/** Two forms in rows the app opens: in one, two fields fail in the same row; in the other the row can be closed, but the app never opens it. */
export function FoldCases() {
  const [names, setNames] = React.useState<unknown[]>([])
  const [asks, setAsks] = React.useState(0)
  const [code, setCode] = React.useState<unknown[]>(['code'])
  return (
    <>
      <Form onFormSubmit={() => undefined}>
        <Accordion
          value={names}
          onValueChange={(next) => {
            if (next.length > names.length) setAsks((count) => count + 1)
            setNames(next)
          }}
        >
          <AccordionItem value="names" title="Names">
            {required('First Name')}
            {required('Last Name')}
          </AccordionItem>
        </Accordion>
        <p>{`Asked to open ${asks} times`}</p>
        <Button type="submit">Save the Names</Button>
      </Form>
      <Form onFormSubmit={() => undefined}>
        <Accordion value={code} onValueChange={(next) => next.length === 0 && setCode(next)}>
          <AccordionItem value="code" title="Code">
            {required('Door Code')}
          </AccordionItem>
        </Accordion>
        <Button type="submit">Save the Code</Button>
      </Form>
    </>
  )
}
