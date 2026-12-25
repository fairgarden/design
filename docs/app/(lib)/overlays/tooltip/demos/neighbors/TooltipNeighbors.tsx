import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from '@fairgarden/design/overlays/tooltip'
import { Button } from '@fairgarden/design/actions/button'
import styles from './neighbors.module.css'

export function TooltipNeighbors() {
  return (
    <TooltipProvider>
      <div className={styles.row}>
        <Tooltip>
          <TooltipTrigger render={<Button iconOnly icon="zoom_in">Zoom In</Button>} />
          <TooltipPopup>Zoom In</TooltipPopup>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button iconOnly icon="zoom_out">Zoom Out</Button>} />
          <TooltipPopup>Zoom Out</TooltipPopup>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger render={<Button iconOnly icon="recenter">Reset View</Button>} />
          <TooltipPopup>Reset View</TooltipPopup>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
}
