import { ScrollArea } from '@fairgarden/design/data/scroll-area'

const beds = 'ABCDEFGHIJKLMNOP'.split('')

export function ScrollAreaBasic() {
  return (
    <ScrollArea label="Watering log" maxBlockSize={160}>
      <ul>
        {beds.map((bed) => (
          <li key={bed}>Bed {bed}: watered Monday</li>
        ))}
      </ul>
    </ScrollArea>
  )
}
