import { Stat, StatBlock } from '@fairgarden/design/data/stat'

export function StatBasic() {
  return (
    <StatBlock>
      <Stat label="Nesting pairs" value="42" />
      <Stat label="Acres protected" value="312" />
    </StatBlock>
  )
}
