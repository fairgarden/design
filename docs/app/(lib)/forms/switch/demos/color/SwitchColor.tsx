import { Switch } from '@fairgarden/design/forms/switch'
import styles from './color.module.css'

/**
 * `secondary` drives the on track and thumb through --role-select;
 * `primary` drives the off track, thumb ring, label and state word.
 */
export function SwitchColor() {
  return (
    <div className={styles.grid}>
      <Switch kind="inline" defaultChecked stateLabels={{ on: 'On', off: 'Off' }}>
        Scope Colors
      </Switch>
      <Switch
        kind="inline"
        defaultChecked
        secondary="indigo"
        stateLabels={{ on: 'On', off: 'Off' }}
      >
        Secondary Indigo
      </Switch>
      <Switch kind="inline" primary="plum" stateLabels={{ on: 'On', off: 'Off' }}>
        Primary Plum
      </Switch>
    </div>
  )
}
