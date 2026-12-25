import { SpecGridItem, SpecSheet } from '@fairgarden/design/data/spec-sheet'

export function SpecSheetBasic() {
  return (
    <SpecSheet heading="Great blue heron">
      <SpecGridItem label="Length">97–137 cm</SpecGridItem>
      <SpecGridItem label="Wingspan">167–201 cm</SpecGridItem>
      <SpecGridItem label="Season">All year</SpecGridItem>
      <SpecGridItem label="Where">The marsh and the lake</SpecGridItem>
    </SpecSheet>
  )
}
