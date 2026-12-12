'use client'

import * as React from 'react'
import { Switch } from '@fairgarden/design/forms/switch'
import styles from './states.module.css'

/**
 * A settings list of rows (on, off, disabled, and a remote save that shows
 * "Saving…"), then an inline switch.
 */
export function SwitchStates() {
  const [alerts, setAlerts] = React.useState(true)
  const [saving, setSaving] = React.useState(false)

  const save = (next: boolean) => {
    setSaving(true)
    window.setTimeout(() => {
      setAlerts(next)
      setSaving(false)
    }, 1200)
  }

  return (
    <div className={styles.stack}>
      <div>
        <Switch
          checked={alerts}
          onCheckedChange={save}
          aria-busy={saving}
          description="Applies at once; saving takes a moment."
          stateLabels={{ on: 'On', off: 'Off' }}
          busyLabel="Saving…"
        >
          Email Alerts
        </Switch>
        <Switch stateLabels={{ on: 'On', off: 'Off' }}>Trail Closures</Switch>
        <Switch disabled stateLabels={{ on: 'On', off: 'Off' }}>Text Messages</Switch>
        <Switch disabled defaultChecked stateLabels={{ on: 'On', off: 'Off' }}>
          Member Mail
        </Switch>
      </div>
      <Switch kind="inline" defaultChecked stateLabels={{ on: 'On', off: 'Off' }}>
        Show Elevation
      </Switch>
    </div>
  )
}
