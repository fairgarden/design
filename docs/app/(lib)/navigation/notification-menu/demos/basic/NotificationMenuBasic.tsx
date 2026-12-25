'use client'

import {
  NotificationItem,
  NotificationList,
  NotificationMenu,
} from '@fairgarden/design/navigation/notification-menu'

export function NotificationMenuBasic() {
  return (
    <NotificationMenu
      label="Notifications"
      count={1}
      countLabel={(count) => `${count} unread`}
    >
      <NotificationList>
        <NotificationItem
          unread
          unreadLabel="Unread:"
          title="The board meeting moved to Thursday"
        />
        <NotificationItem title="Your dues for spring are paid" />
      </NotificationList>
    </NotificationMenu>
  )
}
