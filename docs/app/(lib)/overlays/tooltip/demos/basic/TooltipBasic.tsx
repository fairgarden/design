import {
  Tooltip,
  TooltipPopup,
  TooltipTrigger,
} from '@fairgarden/design/overlays/tooltip'
import { Button } from '@fairgarden/design/actions/button'

export function TooltipBasic() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button iconOnly icon="zoom_in">
            Zoom In
          </Button>
        }
      />
      <TooltipPopup>Zoom In</TooltipPopup>
    </Tooltip>
  )
}
