'use client'

import * as React from 'react'
import { Popover as BasePopover } from '@base-ui/react/popover'

import { Button } from '../../actions/button'
import { Icon } from '../../foundations/icon'
import { dangerScale, Field, FieldDescription, FieldLabel } from '../field'
import { FieldMessages, hasError, refusedControl } from '../field/messages'
import { Input, inputParts } from '../input'
import { Popover, PopoverPopup } from '../../overlays/popover'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { secondaryScaleVariants, type PrimaryScale, type RadixScale } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { Calendar } from './Calendar'
import { dateFormat, toDate, type PlainDate } from './dates'
import styles from './date-field.module.css'

/*
 * Date fields (§10.23) [D221]: a date, a range of dates or a time, picked in
 * the page's locale. A date field is a field box (§10.3) showing the date in
 * the locale's medium style; it opens a Popover (§10.15) holding the
 * Calendar, which picks and closes. The value is a plain ISO date, posted by
 * a hidden input under `name`. The time field is the browser's own time
 * input in the field box: on a phone it opens the system's picker.
 *
 * Implementation (CSS Modules)
 * - Module: date-field.module.css; the fields take no CVA function of their
 *   own: Field carries the axes.
 * - States: the trigger's `:hover` (not disabled) → the edge to --primary12
 *   (D140's field step) [D181]; `data-popup-open` → the same edge;
 *   `:focus-visible` → the ring outside the box [D45, D90]; `:disabled` →
 *   --role-muted, the dotted edge; `data-invalid` (an `error`) → the
 *   error edge, in the danger scale.
 * - Parts: field, trigger, triggerValue, placeholder, panelFoot.
 */

type ColorProps = {
  /** Primary Radix scale: the box, the calendar's days. Never defaulted. */
  primary?: PrimaryScale | null
  /** Secondary Radix scale: the picked day's fill. Never defaulted. */
  secondary?: RadixScale | null
}

type CalendarWords = {
  /** The calendar's previous month button: "Previous month". */
  previousLabel: React.ReactNode
  /** The calendar's next month button: "Next month". */
  nextLabel: React.ReactNode
}

type DateLimits = {
  /** The first day that can be picked, `YYYY-MM-DD`. */
  min?: PlainDate
  /** The last day that can be picked. */
  max?: PlainDate
  /** Days that can't be picked, besides those outside `min`–`max`. */
  isDateDisabled?: (date: PlainDate) => boolean
  /** The day the week starts on, 0 Sunday to 6 Saturday. Default: the locale region's. */
  weekStart?: number
}

type FieldWords = {
  /** The field's label: "Renewal date". */
  label: React.ReactNode
  /** Help under the field. */
  description?: React.ReactNode
  /** What is wrong and what to do, under the field, for as long as you pass it: "Choose a date after 1 March". */
  error?: React.ReactNode
  /** What the box shows with no date: "Choose a date". Not printed: an empty field is an empty box on paper. */
  placeholder?: React.ReactNode
  /** A Clear button in the panel while a date is set: "Clear". Omitted, a date can't be unset. */
  clearLabel?: React.ReactNode
  disabled?: boolean
  className?: string
}

/** Props for DateField: the label, the value, its limits and the calendar's words. */
export type DateFieldProps = FieldWords &
  CalendarWords &
  DateLimits &
  ColorProps & {
    /** The date, `YYYY-MM-DD`, controlled. */
    value?: PlainDate | null
    /** The date first shown, uncontrolled. */
    defaultValue?: PlainDate | null
    /** Called with the date picked, or null when cleared. */
    onValueChange?: (value: PlainDate | null) => void
    /** Posts the date under this name, as `YYYY-MM-DD`. */
    name?: string
  }

function useControlled<T>(value: T | undefined, initial: T, onChange?: (next: T) => void): [T, (next: T) => void] {
  const [own, setOwn] = React.useState<T>(initial)
  const current = value === undefined ? own : value
  return [
    current,
    (next) => {
      if (value === undefined) setOwn(next)
      onChange?.(next)
    },
  ]
}

/** The field box that opens the panel: an icon, then the value or the placeholder. */
function Trigger({
  labelId,
  valueId,
  describedBy,
  invalid,
  disabled,
  empty,
  children,
}: {
  labelId: string
  valueId: string
  describedBy?: string
  invalid: boolean
  disabled?: boolean
  empty: boolean
  children: React.ReactNode
}) {
  const scope = useScopeAttributes()
  return (
    <BasePopover.Trigger
      disabled={disabled}
      render={
        <button
          type="button"
          // An error's edge is in the danger scale, resolved here, as the Input's is.
          {...(invalid ? { ...scope, 'data-invalid': '' } : null)}
          className={cx(styles.trigger, invalid && secondaryScaleVariants[dangerScale])}
          aria-labelledby={`${labelId} ${valueId}`}
          aria-describedby={describedBy}
        />
      }
    >
      <Icon name="calendar_today" size="inline" className={inputParts.icon} />
      {/* Intl's range spacing differs between ICU builds (thin or plain spaces): the browser's wins. */}
      <span id={valueId} className={empty ? styles.placeholder : styles.triggerValue} suppressHydrationWarning>
        {children}
      </span>
    </BasePopover.Trigger>
  )
}

/** A date, picked from a calendar. */
export function DateField(props: DateFieldProps) {
  const {
    label,
    description,
    error,
    placeholder,
    clearLabel,
    disabled,
    className,
    previousLabel,
    nextLabel,
    min,
    max,
    isDateDisabled,
    weekStart,
    primary,
    secondary,
    value: valueProp,
    defaultValue = null,
    onValueChange,
    name,
  } = props
  const { locale } = useLocale()
  const [value, setValue] = useControlled(valueProp, defaultValue, onValueChange)
  const [open, setOpen] = React.useState(false)
  const labelId = React.useId()
  const valueId = React.useId()
  const descriptionId = React.useId()
  const errorId = React.useId()
  const invalid = hasError(error)

  return (
    <Field className={cx(styles.field, className)} invalid={invalid} primary={primary} secondary={secondary}>
      <FieldLabel nativeLabel={false} id={labelId}>
        {label}
      </FieldLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <Trigger
          labelId={labelId}
          valueId={valueId}
          describedBy={cx(description != null && descriptionId, invalid && errorId) || undefined}
          invalid={invalid}
          disabled={disabled}
          empty={value == null}
        >
          {value != null ? dateFormat(locale, { dateStyle: 'medium' }).format(toDate(value)) : placeholder}
        </Trigger>
        <PopoverPopup align="start" aria-labelledby={labelId}>
          <Calendar
            value={value}
            onSelect={(date) => {
              setValue(date)
              setOpen(false)
            }}
            min={min}
            max={max}
            isDateDisabled={isDateDisabled}
            weekStart={weekStart}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
            autoFocus
          />
          {clearLabel != null && value != null ? (
            <div className={styles.panelFoot}>
              <Button
                variant="text"
                size="sm"
                onClick={() => {
                  setValue(null)
                  setOpen(false)
                }}
              >
                {clearLabel}
              </Button>
            </div>
          ) : null}
        </PopoverPopup>
      </Popover>
      {description != null ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      <FieldMessages error={error} id={errorId} />
      {name != null ? <input type="hidden" name={name} value={value ?? ''} /> : null}
    </Field>
  )
}

/** A range of dates: its first and last day. */
export interface DateRange {
  start: PlainDate | null
  end: PlainDate | null
}

/** Props for DateRangeField: the label, the range, its limits and the calendar's words. */
export type DateRangeFieldProps = FieldWords &
  CalendarWords &
  DateLimits &
  ColorProps & {
    /** The range, controlled. */
    value?: DateRange
    /** The range first shown, uncontrolled. */
    defaultValue?: DateRange
    /** Called as the range changes: with its start alone, then whole. */
    onValueChange?: (value: DateRange) => void
    /** Posts the first day under this name. */
    startName?: string
    /** Posts the last day under this name. */
    endName?: string
  }

const EMPTY: DateRange = { start: null, end: null }

/** A range of dates, its first then its last day picked from one calendar. */
export function DateRangeField(props: DateRangeFieldProps) {
  const {
    label,
    description,
    error,
    placeholder,
    clearLabel,
    disabled,
    className,
    previousLabel,
    nextLabel,
    min,
    max,
    isDateDisabled,
    weekStart,
    primary,
    secondary,
    value: valueProp,
    defaultValue = EMPTY,
    onValueChange,
    startName,
    endName,
  } = props
  const { locale } = useLocale()
  const [value, setValue] = useControlled(valueProp, defaultValue, onValueChange)
  const [open, setOpen] = React.useState(false)
  const labelId = React.useId()
  const valueId = React.useId()
  const descriptionId = React.useId()
  const errorId = React.useId()
  const invalid = hasError(error)
  const format = dateFormat(locale, { dateStyle: 'medium' })

  const shown =
    value.start != null && value.end != null
      ? format.formatRange(toDate(value.start), toDate(value.end))
      : value.start != null
        ? format.format(toDate(value.start))
        : placeholder

  // The first pick starts a range; the second ends it, in either order.
  const pick = (date: PlainDate) => {
    if (value.start == null || value.end != null) {
      setValue({ start: date, end: null })
      return
    }
    setValue(date < value.start ? { start: date, end: value.start } : { start: value.start, end: date })
    setOpen(false)
  }

  return (
    <Field className={cx(styles.field, className)} invalid={invalid} primary={primary} secondary={secondary}>
      <FieldLabel nativeLabel={false} id={labelId}>
        {label}
      </FieldLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <Trigger
          labelId={labelId}
          valueId={valueId}
          describedBy={cx(description != null && descriptionId, invalid && errorId) || undefined}
          invalid={invalid}
          disabled={disabled}
          empty={value.start == null}
        >
          {shown}
        </Trigger>
        <PopoverPopup align="start" aria-labelledby={labelId}>
          <Calendar
            range={value}
            onSelect={pick}
            min={min}
            max={max}
            isDateDisabled={isDateDisabled}
            weekStart={weekStart}
            previousLabel={previousLabel}
            nextLabel={nextLabel}
            autoFocus
          />
          {clearLabel != null && value.start != null ? (
            <div className={styles.panelFoot}>
              <Button
                variant="text"
                size="sm"
                onClick={() => {
                  setValue(EMPTY)
                  setOpen(false)
                }}
              >
                {clearLabel}
              </Button>
            </div>
          ) : null}
        </PopoverPopup>
      </Popover>
      {description != null ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      <FieldMessages error={error} id={errorId} />
      {startName != null ? <input type="hidden" name={startName} value={value.start ?? ''} /> : null}
      {endName != null ? <input type="hidden" name={endName} value={value.end ?? ''} /> : null}
    </Field>
  )
}

/** Props for TimeField: the label and the browser time input's own props. */
export type TimeFieldProps = Omit<React.ComponentPropsWithRef<'input'>, 'type' | 'size' | 'prefix'> &
  ColorProps & {
    /** The field's label: "Start time". */
    label: React.ReactNode
    /** Help under the field. */
    description?: React.ReactNode
    /** What your server said was wrong, under the field, for as long as you pass it. */
    error?: React.ReactNode
    /** Said under the field, in a `Form`, for a time outside `min` to `max` or between two steps: "Choose a time from 9:00 to 17:00". */
    limitError?: React.ReactNode
    /** Said under a `required` field that is left empty, in a `Form`: "Choose a time". */
    emptyError?: React.ReactNode
  }

/**
 * A time of day: the browser's time input in the field box, so a
 * phone opens its own picker. Its value is `HH:MM` (24-hour), whatever the
 * reader's clock shows. `step` is in seconds (900 for quarter hours).
 */
export function TimeField(props: TimeFieldProps) {
  const { label, description, error, limitError, emptyError, primary, secondary, className, ...rest } = props
  return (
    <Field className={cx(styles.field, styles.time, className)} primary={primary} secondary={secondary}>
      <FieldLabel>{label}</FieldLabel>
      <Input {...rest} {...(hasError(error) ? refusedControl : null)} type="time" />
      {description != null ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldMessages error={error} emptyError={emptyError} limitError={limitError} />
    </Field>
  )
}
