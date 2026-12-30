'use client'

import * as React from 'react'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { CheckboxGroup } from '@fairgarden/design/forms/checkbox-group'
import { CurrencyField } from '@fairgarden/design/forms/currency-field'
import { DateField } from '@fairgarden/design/forms/date-field'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Input } from '@fairgarden/design/forms/input'
import { NumberField } from '@fairgarden/design/forms/number-field'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Switch } from '@fairgarden/design/forms/switch'

const onOff = { on: 'On', off: 'Off' }
const steps = { decrementLabel: 'Less', incrementLabel: 'More', roleDescription: 'Number' }
const neverChanges = () => () => {}

type Tell = (name: string) => (value: unknown) => void
type How = 'store' | 'layout' | 'effect'

/** Choices the app keeps in the browser, as it does a theme: the server knows nothing of them. */
function Kept({ how, tell }: { how: How; tell: Tell }) {
  const stored = React.useSyncExternalStore(neverChanges, () => true, () => false)
  const [read, setRead] = React.useState(false)
  /* eslint-disable react-hooks/set-state-in-effect -- as many an app does it, and it is to work there */
  React.useLayoutEffect(() => {
    if (how === 'layout') setRead(true)
  }, [how])
  React.useEffect(() => {
    if (how === 'effect') setRead(true)
  }, [how])
  /* eslint-enable react-hooks/set-state-in-effect */
  const kept = how === 'store' ? stored : read

  return (
    <form data-testid={how}>
      <Checkbox name="compact" checked={kept} onCheckedChange={tell(`${how} compact`)}>
        Compact rows
      </Checkbox>
      <Switch name="dark" stateLabels={onOff} checked={kept} onCheckedChange={tell(`${how} dark`)}>
        Dark
      </Switch>
      <RadioGroup name="size" value={kept ? 'large' : 'small'} onValueChange={tell(`${how} size`)} aria-label="Size">
        <Radio value="small">Small</Radio>
        <Radio value="large">Large</Radio>
      </RadioGroup>
      <CheckboxGroup value={kept ? ['plots', 'tools'] : ['plots']} onValueChange={tell(`${how} shown`)} aria-label="Shown">
        <Checkbox name="shown" value="plots">
          Plots
        </Checkbox>
        <Checkbox name="shown" value="tools">
          Tools
        </Checkbox>
      </CheckboxGroup>
    </form>
  )
}

export function KeptCases() {
  const [told, setTold] = React.useState<readonly string[]>([])
  const tell: Tell = (name) => (value) => setTold((before) => [...before, `${name}: ${JSON.stringify(value)}`])
  const awake = React.useSyncExternalStore(neverChanges, () => true, () => false)
  const first = React.useRef<HTMLElement | null>(null)
  const numbers = React.useRef<HTMLFormElement | null>(null)
  const [meters, setMeters] = React.useState<number | null>(1)
  // As soon as the page has its script.
  React.useEffect(() => {
    first.current?.focus()
    // As an app does that keeps a draft.
    if (numbers.current) numbers.current.dataset.draft = new FormData(numbers.current).getAll('beds').join(' + ')
  }, [])

  return (
    <div>
      <Kept how="store" tell={tell} />
      <Kept how="layout" tell={tell} />
      <Kept how="effect" tell={tell} />
      <form data-testid="named">
        <Field name="agree">
          <FieldLabel>Agree to the Rules</FieldLabel>
          <Checkbox ref={first} onCheckedChange={tell('agree')} />
        </Field>
        <Field name="mail">
          <FieldLabel>Letters by Mail</FieldLabel>
          <Switch stateLabels={onOff} onCheckedChange={tell('mail')} />
        </Field>
        <Checkbox name="key" uncheckedValue="none">
          A key
        </Checkbox>
      </form>
      <form ref={numbers} data-testid="numbers">
        <Field name="closed" disabled>
          <NumberField label="Closed" locale="de-DE" defaultValue={1.234} {...steps} />
        </Field>
        <CurrencyField name="fee" label="Fee" currency="USD" disabled defaultValue={5} />
        <Field name="depth">
          <NumberField label="Depth" defaultValue={3.14159} onValueChange={tell('depth')} {...steps} />
        </Field>
        <Field name="part">
          <NumberField label="Part" format={{ style: 'percent' }} defaultValue={0.0725} onValueChange={tell('part')} {...steps} />
        </Field>
        <Field name="rate">
          <NumberField label="Rate" format={{ style: 'percent' }} step={0.0025} defaultValue={0.07} onValueChange={tell('rate')} {...steps} />
        </Field>
        <Field name="fine">
          <NumberField label="Fine" step={0.00001} defaultValue={1.00008} onValueChange={tell('fine')} {...steps} />
        </Field>
        {[5, 5, 1234].map((beds, index) => (
          <Field key={index} name="beds">
            <NumberField label={`Beds ${index + 1}`} defaultValue={beds} {...steps} />
          </Field>
        ))}
        <Field name="height">
          <NumberField label="Height" locale="de-DE" defaultValue={1.234} {...steps} />
        </Field>
        <CurrencyField name="two" label="First of Two" currency="USD" defaultValue={1234.5} />
        <CurrencyField name="two" label="Second of Two" currency="USD" defaultValue={1234.5} />
      </form>
      <form data-testid="limits">
        <Field name="dose">
          <NumberField label="Dose" min={0.0001} defaultValue={0.0001} onValueChange={tell('dose')} {...steps} />
        </Field>
        <Field name="slope">
          <NumberField label="Slope" format={{ style: 'percent' }} min={0.001} defaultValue={0.0725} onValueChange={tell('slope')} {...steps} />
        </Field>
        <Field name="feet">
          <NumberField
            label="Feet"
            value={meters === null ? null : meters / 0.3048}
            onValueChange={(feet) => setMeters(feet === null ? null : feet * 0.3048)}
            {...steps}
          />
        </Field>
      </form>
      <form data-testid="bengali">
        <Field name="weight">
          <NumberField label="Weight" locale="bn" defaultValue={1234.5} onValueChange={tell('weight')} {...steps} />
        </Field>
        <Field name="cover">
          <NumberField label="Cover" locale="bn" format={{ style: 'percent' }} defaultValue={0.4} onValueChange={tell('cover')} {...steps} />
        </Field>
      </form>
      <form data-testid="given-back" action="/early">
        <Field>
          <FieldLabel>For the Treasurer</FieldLabel>
          <Input onValueChange={tell('treasurer')} />
        </Field>
        <CurrencyField name="dues" label="Dues" currency="USD" defaultValue={40} />
        <DateField name="day" label="Day" calendarLabel="Choose a date" previousLabel="Previous month" nextLabel="Next month" />
        <Field name="hours">
          <NumberField label="Hours" {...steps} />
        </Field>
        <Field>
          <FieldLabel>For Everyone</FieldLabel>
          <Input onValueChange={tell('everyone')} />
        </Field>
      </form>
      <ul data-testid="told" data-awake={awake}>
        {told.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
    </div>
  )
}
