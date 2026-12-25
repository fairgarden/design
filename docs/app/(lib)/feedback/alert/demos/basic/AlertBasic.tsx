import { Alert } from '@fairgarden/design/feedback/alert'

export function AlertBasic() {
  return (
    <Alert
      status="info"
      statusLabel="Information"
      title="The north gate is closed."
    >
      Use the gate on River Road until Friday.
    </Alert>
  )
}
