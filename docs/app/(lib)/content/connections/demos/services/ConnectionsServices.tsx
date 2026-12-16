import { Button } from '@fairgarden/design/actions/button'
import { Connection, Connections } from '@fairgarden/design/content/connections'

/** The garden's connected services. */
export function ConnectionsServices() {
  return (
    <Connections aria-label="Connected services">
      <Connection name="Payments" status="connected" statusLabel="Connected" detail="Last payout March 12" actions={<Button size="sm">Settings</Button>} />
      <Connection
        name="Mailing list"
        status="attention"
        statusLabel="Needs attention"
        detail="The list’s password changed. Reconnect to keep members in step."
        actions={<Button variant="solid" size="sm">Reconnect</Button>}
      />
      <Connection name="Shared calendar" status="disconnected" statusLabel="Not connected" actions={<Button size="sm">Connect</Button>} />
    </Connections>
  )
}
