import { Switch } from '@fairgarden/design/forms/switch'
import { PresetGround } from '@/components/PresetGround'
import styles from './grounds.module.css'

const presets = ['paper', 'forest'] as const

/** On is green on paper and the inverse pair on forest; position, thumb shape and edge weight carry it on both. */
export function SwitchGrounds() {
  return (
    <div className={styles.row}>
      {presets.map((preset) => (
        <PresetGround key={preset} preset={preset} className={styles.face}>
          <span className={styles.name}>{preset}</span>
          <div>
            <Switch defaultChecked stateLabels={{ on: 'On', off: 'Off' }}>Map Labels</Switch>
            <Switch stateLabels={{ on: 'On', off: 'Off' }}>Contour Lines</Switch>
            <Switch disabled stateLabels={{ on: 'On', off: 'Off' }}>Satellite View</Switch>
          </div>
        </PresetGround>
      ))}
    </div>
  )
}
