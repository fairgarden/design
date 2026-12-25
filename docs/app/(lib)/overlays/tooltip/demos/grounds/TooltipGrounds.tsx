import { Tooltip, TooltipPopup, TooltipTrigger } from '@fairgarden/design/overlays/tooltip'
import { Button } from '@fairgarden/design/actions/button'
import { PresetGround } from '@/components/PresetGround'
import styles from './grounds.module.css'

const presets = ['paper', 'forest'] as const

/** The Button follows its ground, and the tooltip never does: it is the overlay scope everywhere. */
export function TooltipGrounds() {
  return (
    <div className={styles.row}>
      {presets.map((preset) => (
        <PresetGround key={preset} preset={preset} className={styles.face}>
          <p className={styles.name}>{preset}</p>
          <Tooltip>
            <TooltipTrigger render={<Button iconOnly icon="link">Copy Link</Button>} />
            <TooltipPopup>Copy Link</TooltipPopup>
          </Tooltip>
        </PresetGround>
      ))}
    </div>
  )
}
