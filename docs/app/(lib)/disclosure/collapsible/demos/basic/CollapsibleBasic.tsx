import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@fairgarden/design/disclosure/collapsible'

export function CollapsibleBasic() {
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>Deed restrictions</CollapsibleTrigger>
      <CollapsiblePanel>
        <p>No subdivision and no new structures.</p>
      </CollapsiblePanel>
    </Collapsible>
  )
}
