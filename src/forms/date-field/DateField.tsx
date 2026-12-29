'use client'

import * as React from 'react'
import { Popover as BasePopover } from '@base-ui/react/popover'

import { Button } from '../../actions/button'
import { Icon } from '../../foundations/icon'
import { dangerScale, Field, FieldDescription, FieldLabel } from '../field'
import { FieldMessages, hasError, refusedControl } from '../field/messages'
import { Input, inputParts } from '../input'
import { Popover, PopoverPopup, PopoverTrigger } from '../../overlays/popover'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { secondaryScaleVariants, type PrimaryScale, type RadixScale } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'
import { usePosted } from '../../utils/usePosted'
import { Calendar } from './Calendar'
import { dateFormat, toDate, type PlainDate } from './dates'
import { parseDate } from './parseDate'
import styles from './date-field.module.css'

/*
 * Date fields (§10.23) [D221]: a date, a range of dates or a time, in the
 * page's locale. A date is typed in an Input (§10.3), in the locale's figures
 * or in words, and is written in its medium style once somebody leaves the
 * field; the button at the Input's end opens a Popover (§10.15) holding the
 * Calendar, which picks and closes. A range is picked from the calendar
 * alone. The value is a plain ISO date, which is what a form posts under
 * `name`. The time field is the browser's own time input in the field box:
 * on a phone it opens the system's picker.
 *
 * Implementation (CSS Modules)
 * - Module: date-field.module.css; the fields take no CVA function of their
 *   own: Field carries the axes.
 * - States: a date's box is the Input's; a range's is its trigger's own:
 *   `:hover` (not disabled) → the edge to --primary12
 *   (D140's field step) [D181]; `data-popup-open` → the same edge;
 *   `:focus-visible` → the ring outside the box [D45, D90]; `:disabled` →
 *   --role-muted, the dotted edge; `data-invalid` (an `error`) → the
 *   error edge, in the danger scale.
 * - Parts: field, box (the Input, for the panel to stand at), calendarButton,
 *   trigger, triggerValue, placeholder, panelFoot.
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
  /** What is wrong and what to do, under the field, for as long as you pass it: "That day is taken. Choose another." */
  error?: React.ReactNode
  /** A Clear button in the panel while a date is set: "Clear". Without it a range can't be unset, and a date only by emptying its box. */
  clearLabel?: React.ReactNode
  disabled?: boolean
  className?: string
}

/** Props for DateField: the label, the value, its limits, and the calendar's words. */
export type DateFieldProps = FieldWords &
  CalendarWords &
  DateLimits &
  ColorProps & {
    /** The date, `YYYY-MM-DD`, controlled. */
    value?: PlainDate | null
    /** The date first shown, uncontrolled. */
    defaultValue?: PlainDate | null
    /** Called with a date once it is picked, or typed and left; null when the field is emptied. */
    onValueChange?: (value: PlainDate | null) => void
    /** The name of the button that opens the calendar: "Choose a date". */
    calendarLabel: React.ReactNode
    /**
     * Said under the field for what is no date, or for a day outside `min` to
     * `max` or that can't be had: "Enter a date from March 1, such as
     * 3/14/2027". It appears once somebody leaves the field or sends the form,
     * and goes as soon as the date is right. In an ordinary form the browser
     * says it too, if it is a string.
     */
    limitError?: React.ReactNode
    /** Said under a `required` field that is left empty, in a `Form`: "Enter a date". */
    emptyError?: React.ReactNode
    /** Not printed: an empty field is an empty box on paper. How to write a date belongs in `description`, which stays. */
    placeholder?: string
    required?: boolean
    /** What the browser may fill in: "bday" for the reader's own birthday. */
    autoComplete?: string
    /**
     * Posts the date under this name, as `YYYY-MM-DD`. Before the page has its
     * script, or without one, what was typed is posted as it is: read both
     * with `readDate`.
     */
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
      {/* Intl's range spacing differs between ICU builds (thin or plain spaces): the browser's wins. */}
      <span id={valueId} className={empty ? styles.placeholder : styles.triggerValue} suppressHydrationWarning>
        {children}
      </span>
      <Icon name="calendar_today" size="inline" className={inputParts.icon} />
    </BasePopover.Trigger>
  )
}

/** A date, typed or picked from a calendar. */
export function DateField(props: DateFieldProps) {
  const {
    label,
    description,
    error,
    limitError,
    emptyError,
    placeholder,
    calendarLabel,
    clearLabel,
    required,
    disabled,
    autoComplete,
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

  const accepts = (date: PlainDate) => (min == null || date >= min) && (max == null || date <= max) && !isDateDisabled?.(date)
  const written = (date: PlainDate | null) => (date == null ? '' : dateFormat(locale, { dateStyle: 'medium' }).format(toDate(date)))
  // What is being typed, until somebody leaves the field: then it shows the date it was read as.
  const [draft, setDraft] = React.useState<string | null>(null)
  const shown = draft ?? written(value)
  /** The date in the box now: null when it is empty, undefined when it holds none the field takes. */
  const typed = draft == null ? value : parseDate(draft, locale, accepts)

  /*
   * Whether the date is right is on the input itself, and up to date with
   * every key, so no form is sent over a wrong one; the Field shows it only
   * once somebody has left the field or sent the form (`validationMode`), as
   * the Currency Field does.
   */
  const box = React.useRef<HTMLDivElement | null>(null)
  const control = React.useRef<HTMLInputElement | null>(null)
  const complaint = [limitError, description, label].find((words) => typeof words === 'string' && words !== '') as string | undefined
  const mark = (date: PlainDate | null | undefined) => control.current?.setCustomValidity(date === undefined ? (complaint ?? '✕') : '')
  useIsoLayoutEffect(() => mark(typed))
  usePosted(control, typed ?? '')

  /** Takes a date as the field's own, and writes it out. */
  const take = (date: PlainDate | null) => {
    // Before React draws it: the Field looks at the input as soon as its value has changed.
    mark(date)
    setDraft(null)
    if (date !== value) setValue(date)
  }
  /** Takes what was typed. What can't be read stays as it is, marked, to be corrected. */
  const settle = () => {
    if (draft != null && typed !== undefined) take(typed)
  }

  return (
    <Field className={cx(styles.field, className)} validationMode="onBlur" primary={primary} secondary={secondary}>
      <FieldLabel id={labelId}>{label}</FieldLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <div ref={box}>
          <Input
            ref={control}
            value={shown}
            name={name}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            autoComplete={autoComplete}
            {...(hasError(error) ? refusedControl : null)}
            onChange={(event) => {
              const box = event.currentTarget
              const date = parseDate(box.value, locale, accepts)
              mark(date)
              // Nobody is in the box: it was filled in before the page had its script, or by the browser, and is left already.
              if (date !== undefined && (box.getRootNode() as Document | ShadowRoot).activeElement !== box) take(date)
              else setDraft(box.value)
            }}
            onBlur={settle}
            // Enter sends the form, with the date as it was read.
            onKeyDown={(event) => {
              if (event.key === 'Enter') settle()
            }}
            suffix={
              <PopoverTrigger
                variant="text"
                size="sm"
                iconOnly
                icon="calendar_today"
                disabled={disabled}
                aria-describedby={labelId}
                className={styles.calendarButton}
              >
                {calendarLabel}
              </PopoverTrigger>
            }
          />
        </div>
        <PopoverPopup anchor={box} align="start" aria-labelledby={labelId}>
          <Calendar
            value={typed ?? null}
            onSelect={(date) => {
              take(date)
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
          {clearLabel != null && typed != null ? (
            <div className={styles.panelFoot}>
              <Button
                variant="text"
                size="sm"
                onClick={() => {
                  take(null)
                  setOpen(false)
                }}
              >
                {clearLabel}
              </Button>
            </div>
          ) : null}
        </PopoverPopup>
      </Popover>
      {description != null ? <FieldDescription>{description}</FieldDescription> : null}
      <FieldMessages error={error} emptyError={emptyError} limitError={limitError} />
    </Field>
  )
}

/** A range of dates: its first and last day. */
export interface DateRange {
  start: PlainDate | null
  end: PlainDate | null
}

/** Props for DateRangeField: the label, the range, its limits, and the calendar's words. */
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
    /** What the box shows with no dates: "Choose the dates". Not printed: an empty field is an empty box on paper. */
    placeholder?: React.ReactNode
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
