import {
  Popover,
  PopoverArrow,
  PopoverDescription,
  PopoverPopup,
  PopoverSource,
  PopoverTitle,
  PopoverTrigger,
} from '@fairgarden/design/overlays/popover'
import styles from './triggers.module.css'

export function PopoverTriggers() {
  return (
    <div className={styles.stack}>
      <p className={styles.label}>
        Membership Tier{' '}
        <Popover>
          <PopoverTrigger kind="hint">About membership tiers</PopoverTrigger>
          <PopoverPopup>
            <PopoverArrow />
            <PopoverTitle>Membership tiers</PopoverTitle>
            <PopoverDescription>
              Every tier has the same vote. Tiers renew each spring.
            </PopoverDescription>
          </PopoverPopup>
        </Popover>
      </p>

      <p className={styles.copy}>
        The parcel is protected by a{' '}
        <Popover>
          <PopoverTrigger kind="term">conservation easement</PopoverTrigger>
          <PopoverPopup kind="definition">
            <PopoverArrow />
            <PopoverTitle>Conservation easement</PopoverTitle>
            <PopoverDescription>
              A legal limit on development that stays with the deed.
            </PopoverDescription>
            <PopoverSource>Land Trust Handbook, 2024</PopoverSource>
          </PopoverPopup>
        </Popover>{' '}
        held by the trust.
      </p>
    </div>
  )
}
