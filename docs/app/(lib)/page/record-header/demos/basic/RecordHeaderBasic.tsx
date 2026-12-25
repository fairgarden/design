import {
  RecordHeader,
  RecordHeaderFact,
} from '@fairgarden/design/page/record-header'

export function RecordHeaderBasic() {
  return (
    <RecordHeader
      eyebrow="Member"
      title="Maya Ortiz"
      facts={
        <>
          <RecordHeaderFact label="Member since">March 2019</RecordHeaderFact>
          <RecordHeaderFact label="Plot">Bed A</RecordHeaderFact>
        </>
      }
    />
  )
}
