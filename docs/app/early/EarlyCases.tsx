'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Autocomplete } from '@fairgarden/design/forms/autocomplete'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { CheckboxGroup } from '@fairgarden/design/forms/checkbox-group'
import { Combobox } from '@fairgarden/design/forms/combobox'
import { AmountPicker, CurrencyField } from '@fairgarden/design/forms/currency-field'
import { DateField } from '@fairgarden/design/forms/date-field'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { FileUpload } from '@fairgarden/design/forms/file-upload'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { NumberField } from '@fairgarden/design/forms/number-field'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Search } from '@fairgarden/design/forms/search'
import { Slider } from '@fairgarden/design/forms/slider'
import { Switch } from '@fairgarden/design/forms/switch'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import styles from './early.module.css'

const plants = [{ value: 'Basil' }, { value: 'Beans' }, { value: 'Carrots' }]
const pages = Array.from({ length: 40 }, (_, index) => ({ title: `Plot ${index + 1}`, href: `/plots/${index + 1}` }))

const neverChanges = () => () => {}

export function EarlyCases() {
  // What the app is told, in order.
  const [told, setTold] = React.useState<readonly string[]>([])
  const tell = (name: string) => (value: unknown) => setTold((before) => [...before, `${name}: ${JSON.stringify(value)}`])
  const [title, setTitle] = React.useState('')
  const [notes, setNotes] = React.useState('Kept ')
  const [key, setKey] = React.useState(false)
  const [gift, setGift] = React.useState<number | null>(null)
  const [share, setShare] = React.useState<number | null>(15)
  const awake = React.useSyncExternalStore(neverChanges, () => true, () => false)

  return (
    <div className={styles.page}>
      <div className={styles.column} data-testid="column">
        <SidebarNav label="Plots" currentPath="/plots/30" items={[{ title: 'Plots', items: pages }]} />
      </div>
      <div>
        <Search label="Search" clearLabel="Clear" submitLabel="Search" emptyText="None" items={plants} onValueChange={tell('search')} />
        <Form onSubmit={(event) => event.preventDefault()}>
          <Field name="name">
            <FieldLabel>Name</FieldLabel>
            <Input defaultValue="Ada" onValueChange={tell('name')} />
          </Field>
          <Field name="title">
            <FieldLabel>Title</FieldLabel>
            <Input
              value={title}
              onValueChange={(next) => {
                setTitle(next)
                tell('title')(next)
              }}
            />
          </Field>
          <Field name="about">
            <FieldLabel>About</FieldLabel>
            <Input multiline limit={40} defaultValue="Two lines," onValueChange={tell('about')} />
          </Field>
          <Field name="notes">
            <FieldLabel>Notes</FieldLabel>
            <Input
              multiline
              value={notes}
              onValueChange={(next) => {
                setNotes(next)
                tell('notes')(next)
              }}
            />
          </Field>
          <Field name="left">
            <FieldLabel>Left Alone</FieldLabel>
            <Input multiline defaultValue={'\nLeft as it is'} onValueChange={tell('left')} />
          </Field>
          <Fieldset>
            <FieldsetLegend>Work Days</FieldsetLegend>
            <Field name="days">
              <CheckboxGroup defaultValue={['friday']} onValueChange={tell('days')}>
                <Checkbox value="friday">Friday</Checkbox>
                <Checkbox value="saturday">Saturday</Checkbox>
                <Checkbox value="sunday">Sunday</Checkbox>
              </CheckboxGroup>
            </Field>
          </Fieldset>
          <Field name="key">
            <Checkbox
              kind="card"
              checked={key}
              onCheckedChange={(next) => {
                setKey(next)
                tell('key')(next)
              }}
            >
              A key to the shed
            </Checkbox>
          </Field>
          <Field name="held">
            <Checkbox readOnly onCheckedChange={tell('held')}>
              Can’t be changed
            </Checkbox>
          </Field>
          <Fieldset>
            <FieldsetLegend>Tools</FieldsetLegend>
            <Field name="tools">
              <RadioGroup defaultValue="own" onValueChange={tell('tools')}>
                <Radio value="own">I bring my own</Radio>
                <Radio value="borrow">I borrow from the shed</Radio>
              </RadioGroup>
            </Field>
          </Fieldset>
          <Fieldset>
            <FieldsetLegend>Plot Size</FieldsetLegend>
            <Field name="size">
              <RadioGroup kind="pill" defaultValue="half" onValueChange={tell('size')}>
                <Radio value="half">Half</Radio>
                <Radio value="full">Full</Radio>
              </RadioGroup>
            </Field>
          </Fieldset>
          <Field name="reminders">
            <Switch stateLabels={{ on: 'On', off: 'Off' }} onCheckedChange={tell('reminders')}>
              Reminders
            </Switch>
          </Field>
          <Field name="hours">
            <NumberField label="Hours" decrementLabel="Fewer" incrementLabel="More" roleDescription="Number" onValueChange={tell('hours')} />
          </Field>
          <Field name="width">
            <NumberField label="Width" suffix="m" defaultValue={3.5} step="any" decrementLabel="Narrower" incrementLabel="Wider" onValueChange={tell('width')} />
          </Field>
          <Field name="plant">
            <FieldLabel>Plant</FieldLabel>
            <Autocomplete clearLabel="Clear" triggerLabel="Open" emptyText="None" items={plants} onValueChange={tell('plant')} />
          </Field>
          <Field name="bed">
            <FieldLabel>Bed</FieldLabel>
            <Combobox clearLabel="Clear" triggerLabel="Open" emptyText="None" items={plants.map(({ value }) => ({ value, label: value }))} onInputValueChange={tell('bed')} />
          </Field>
          <CurrencyField
            name="gift"
            label="Gift"
            currency="USD"
            value={gift}
            onValueChange={(next) => {
              setGift(next)
              tell('gift')(next)
            }}
          />
          <CurrencyField name="dues" label="Dues" currency="USD" defaultValue={40} onValueChange={tell('dues')} />
          <AmountPicker
            name="share"
            label="Share of the Water"
            otherLabel="Other share"
            currency="USD"
            amounts={[10, 25]}
            value={share}
            onValueChange={(next) => {
              setShare(next)
              tell('share')(next)
            }}
          />
          <DateField
            name="starts"
            label="Starts"
            calendarLabel="Choose a date"
            previousLabel="Previous month"
            nextLabel="Next month"
            defaultValue="2027-03-14"
            onValueChange={tell('starts')}
          />
          <Field name="water">
            <Slider label="Water" defaultValue={20} onValueChange={tell('water')} />
          </Field>
          <FileUpload name="papers" label="Papers" browseLabel="Browse" onFiles={(files) => tell('papers')(files.map((file) => file.name))} />
          <FormActions>
            <Button type="submit" variant="solid" size="lg">
              Send
            </Button>
          </FormActions>
        </Form>
        <ul data-testid="told" data-awake={awake}>
          {told.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
