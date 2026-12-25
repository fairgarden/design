import { Switch } from '@fairgarden/design/forms/switch'

export function SwitchBasic() {
  return (
    <Switch defaultChecked stateLabels={{ on: 'On', off: 'Off' }}>
      Trail Closures
    </Switch>
  )
}
