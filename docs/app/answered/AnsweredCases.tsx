'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import styles from './answered.module.css'

type Errors = Record<string, string>
type Answers = Record<string, unknown>

const CLOSED = 'The shed is closed then.'
const AWAY = 'We couldn’t look that up. Try again.'

interface BoxProps {
  name: string
  label: string
  required?: boolean
  defaultValue?: string
  value?: string
  onValueChange?: (value: string) => void
}

function Box({ name, label, ...props }: BoxProps) {
  return (
    <Field name={name}>
      <FieldLabel>{label}</FieldLabel>
      <Input {...props} />
      <FieldError />
    </Field>
  )
}

function Foot({ busy, sent }: { busy?: boolean; sent: readonly string[] }) {
  return (
    <>
      <FormActions>
        <Button type="submit" variant="solid" size="lg">
          {busy ? 'Sending…' : 'Send'}
        </Button>
      </FormActions>
      <ol data-testid="sent">
        {sent.map((one, index) => (
          <li key={index}>{one}</li>
        ))}
      </ol>
    </>
  )
}

/** Stands in for a server that knows when the shed is closed, and is away the first time it is asked about a Friday. */
function useServer() {
  const [sent, setSent] = React.useState<string[]>([])
  const [errors, setErrors] = React.useState<Errors>({})
  const [busy, setBusy] = React.useState(false)
  const wasAway = React.useRef(false)
  const send = (answers: Answers) => {
    const day = String(answers.day)
    setSent((before) => [...before, `${day} ${String(answers.hour)}`])
    setBusy(true)
    window.setTimeout(() => {
      const isAway = day === 'Friday' && !wasAway.current
      wasAway.current ||= isAway
      setErrors(isAway ? { day: AWAY } : day === 'Saturday' && Number(answers.hour) > 12 ? { day: CLOSED, hour: 'Earlier, perhaps.' } : {})
      setBusy(false)
    }, 400)
  }
  return { sent, errors, busy, send }
}

function Visit() {
  const { sent, errors, busy, send } = useServer()
  return (
    <Form aria-label="Visit" errors={errors} busy={busy} onFormSubmit={send}>
      <Box name="day" label="Day" defaultValue="Saturday" />
      <Box name="hour" label="Hour" defaultValue="15" />
      <Box name="who" label="Who" defaultValue="Ana" required />
      <Foot busy={busy} sent={sent} />
    </Form>
  )
}

/** As an app that keeps one message, and writes the object anew each time. */
function OneMessage() {
  const { sent, errors, busy, send } = useServer()
  return (
    <Form aria-label="One Message" errors={errors.day ? { day: errors.day } : {}} busy={busy} onFormSubmit={send}>
      <Box name="day" label="Day" defaultValue="Saturday" />
      <Box name="hour" label="Hour" defaultValue="15" />
      <Foot busy={busy} sent={sent} />
    </Form>
  )
}

const MONDAY: Errors = { day: 'Nobody is here on Mondays.' }
const NONE: Errors = {}

/** An app that knows by itself what is wrong, always says it with the same object, and sends nothing then. */
function OwnRule() {
  const [day, setDay] = React.useState('Monday')
  const [sent, setSent] = React.useState<string[]>([])
  const errors = day === 'Monday' ? MONDAY : NONE
  return (
    <Form aria-label="Own Rule" errors={errors} onFormSubmit={() => (errors === NONE ? setSent((before) => [...before, day]) : undefined)}>
      <Box name="day" label="Day" value={day} onValueChange={setDay} />
      <Foot sent={sent} />
    </Form>
  )
}

export function AnsweredCases() {
  return (
    <main className={styles.page}>
      <Visit />
      <OneMessage />
      <OwnRule />
    </main>
  )
}
