'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Link } from '@fairgarden/design/actions/link'
import {
  NotificationEmpty,
  NotificationItem,
  NotificationList,
  NotificationMenu,
} from '@fairgarden/design/navigation/notification-menu'

const initial = [
  { id: 'a', title: 'Maya Ortiz applied for membership', time: '12 minutes ago', unread: true },
  { id: 'b', title: 'The board meeting moved to Thursday', time: '2 hours ago', unread: true },
  { id: 'c', title: 'Your dues for spring are paid', time: 'Yesterday', unread: false },
]

/** Two unread notifications: the count beside the bell, and "Mark all as read" at the foot. */
export function NotificationMenuInbox() {
  const [items, setItems] = React.useState(initial)
  const unread = items.filter((item) => item.unread).length
  return (
    <NotificationMenu
      label="Notifications"
      count={unread}
      countLabel={(count) => `${count} unread`}
      footer={
        <>
          <Button
            variant="text"
            size="sm"
            disabled={unread === 0}
            onClick={() => setItems((was) => was.map((item) => ({ ...item, unread: false })))}
          >
            Mark All as Read
          </Button>
          <Link kind="standalone" href="#notifications">
            See all
          </Link>
        </>
      }
    >
      {items.length === 0 ? (
        <NotificationEmpty>You’re all caught up.</NotificationEmpty>
      ) : (
        <NotificationList>
          {items.map((item) => (
            <NotificationItem
              key={item.id}
              href={`#${item.id}`}
              title={item.title}
              time={item.time}
              unread={item.unread}
              unreadLabel="Unread:"
            />
          ))}
        </NotificationList>
      )}
    </NotificationMenu>
  )
}
