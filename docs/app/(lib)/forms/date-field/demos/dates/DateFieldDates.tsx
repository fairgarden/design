'use client'

import * as React from 'react'
import { DateField, DateRangeField, TimeField, today } from '@fairgarden/design/forms/date-field'
import styles from './dates.module.css'

/** A renewal date, a birthday, an event's days and a meeting's start. */
export function DateFieldDates() {
  const [renewal, setRenewal] = React.useState<string | null>('2027-03-10')
  return (
    <div className={styles.stack}>
      <DateField
        label="Renewal Date"
        value={renewal}
        onValueChange={setRenewal}
        min="2027-01-01"
        calendarLabel="Choose a date"
        clearLabel="Clear"
        limitError="Enter a date in 2027 or later, such as 3/14/2027."
        previousLabel="Previous month"
        nextLabel="Next month"
        name="renewal"
      />
      <DateField
        label="Your Birthday"
        description="Such as 3/14/1961."
        autoComplete="bday"
        max={today()}
        calendarLabel="Choose a date"
        limitError="Enter the day you were born, such as 3/14/1961."
        previousLabel="Previous month"
        nextLabel="Next month"
        name="birthday"
      />
      <DateRangeField
        label="Event Dates"
        defaultValue={{ start: '2027-03-03', end: '2027-03-05' }}
        placeholder="Choose the dates"
        previousLabel="Previous month"
        nextLabel="Next month"
      />
      <TimeField label="Start Time" defaultValue="19:00" step={900} />
    </div>
  )
}
