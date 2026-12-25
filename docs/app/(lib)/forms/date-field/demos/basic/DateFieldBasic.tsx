import { DateField } from '@fairgarden/design/forms/date-field'

export function DateFieldBasic() {
  return (
    <DateField
      label="Renewal Date"
      defaultValue="2027-03-10"
      calendarLabel="Choose a date"
      limitError="Enter a date, such as 3/14/2027."
      previousLabel="Previous month"
      nextLabel="Next month"
    />
  )
}
