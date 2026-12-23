import { Link } from '@fairgarden/design/actions/link'
import { ActivityFeed, ActivityItem } from '@fairgarden/design/content/activity'
import { Avatar, AvatarFallback } from '@fairgarden/design/feedback/avatar'

/** An amendment's path, newest first. */
export function ActivityFeedHistory() {
  return (
    <ActivityFeed aria-label="History">
      <ActivityItem
        avatar={<Avatar size="sm"><AvatarFallback>SL</AvatarFallback></Avatar>}
        actor="Sam Lee"
        time={<time dateTime="2027-03-12">March 12</time>}
        detail={<Link kind="standalone" href="#changes">View the changes</Link>}
      >
        revised the amendment to Article IV
      </ActivityItem>
      <ActivityItem time={<time dateTime="2027-03-10">March 10</time>}>Comments closed</ActivityItem>
      <ActivityItem actor="The board" time={<time dateTime="2027-03-08">March 8</time>}>
        sent the amendment to the members for comment
      </ActivityItem>
      <ActivityItem avatar={<Avatar size="sm"><AvatarFallback>MO</AvatarFallback></Avatar>} actor="Maya Ortiz" time={<time dateTime="2027-03-01">March 1</time>}>
        proposed an amendment to Article IV
      </ActivityItem>
    </ActivityFeed>
  )
}
