'use client'

import * as React from 'react'
import { DateField, DateRangeField, TimeField } from '@fairgarden/design/forms/date-field'
import styles from './dates.module.css'

/** A renewal date, an event's days and a meeting's start. */
export function DateFieldDates() {
  const [renewal, setRenewal] = React.useState<string | null>('2027-03-10')
  return (
    <div className={styles.stack}>
      <DateField
        label="Renewal date"
        value={renewal}
        onValueChange={setRenewal}
        placeholder="Choose a date"
        clearLabel="Clear"
        previousLabel="Previous month"
        nextLabel="Next month"
        name="renewal"
      />
      <DateRangeField
        label="Event dates"
        defaultValue={{ start: '2027-03-03', end: '2027-03-05' }}
        placeholder="Choose the dates"
        previousLabel="Previous month"
        nextLabel="Next month"
      />
      <TimeField label="Start time" defaultValue="19:00" step={900} />
    </div>
  )
}
