import {
  EmptyState,
  EmptyStateAction,
  EmptyStateHeading,
  EmptyStateText,
} from '@fairgarden/design/content/empty-state'
import { Button } from '@fairgarden/design/actions/button'

export function EmptyStateBasic() {
  return (
    <EmptyState>
      <EmptyStateHeading>No events this week</EmptyStateHeading>
      <EmptyStateText>New events appear every Monday.</EmptyStateText>
      <EmptyStateAction>
        <Button>See Past Events</Button>
      </EmptyStateAction>
    </EmptyState>
  )
}
