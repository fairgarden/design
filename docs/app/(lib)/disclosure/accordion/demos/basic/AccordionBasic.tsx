import {
  Accordion,
  AccordionItem,
} from '@fairgarden/design/disclosure/accordion'

export function AccordionBasic() {
  return (
    <Accordion defaultValue={['hours']}>
      <AccordionItem value="hours" title="Hours and seasons">
        <p>Open dawn to dusk every day.</p>
      </AccordionItem>
      <AccordionItem value="parking" title="Parking and transit">
        <p>Twelve spaces at the north lot.</p>
      </AccordionItem>
    </Accordion>
  )
}
