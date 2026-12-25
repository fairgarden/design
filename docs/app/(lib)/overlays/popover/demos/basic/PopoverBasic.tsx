import {
  Popover,
  PopoverArrow,
  PopoverDescription,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from '@fairgarden/design/overlays/popover'

export function PopoverBasic() {
  return (
    <Popover>
      <PopoverTrigger variant="outline">Parking Hours</PopoverTrigger>
      <PopoverPopup>
        <PopoverArrow />
        <PopoverTitle>Parking hours</PopoverTitle>
        <PopoverDescription>
          The trailhead lot opens at dawn and closes at dusk.
        </PopoverDescription>
      </PopoverPopup>
    </Popover>
  )
}
