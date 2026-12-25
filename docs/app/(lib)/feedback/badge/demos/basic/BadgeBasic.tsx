import { Badge } from '@fairgarden/design/feedback/badge'

export function BadgeBasic() {
  return (
    <>
      <Badge status="success">Active</Badge>{' '}
      <Badge status="warning">Due</Badge>
    </>
  )
}
