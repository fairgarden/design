'use client'

import * as React from 'react'
import { SidebarNav, type SidebarNavItem } from '@fairgarden/design/navigation/sidebar-nav'

const items: SidebarNavItem[] = [
  {
    title: 'Members',
    items: [
      { title: 'Directory', href: '/members', icon: 'person' },
      { title: 'Applications', href: '/members/applications', icon: 'description', count: 3 },
    ],
  },
  {
    title: 'Messages',
    items: [
      { title: 'Notifications', href: '/notifications', icon: 'notifications', count: 12 },
      { title: 'Mailing lists', href: '/lists', icon: 'mail', status: 'warning', statusLabel: 'Needs review' },
      { title: 'Archive', href: '/archive' },
    ],
  },
]

/**
 * An app's navigation: icons, counts and a status, and the column closing
 * to a rail. The app keeps `collapsed` in a preference the first render
 * reads; this demo keeps it in state.
 */
export function SidebarNavApp() {
  const [collapsed, setCollapsed] = React.useState(false)
  return (
    <SidebarNav
      label="Workspace"
      items={items}
      currentPath="/members/applications"
      countLabel={(count) => `${count} new`}
      rail
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      collapseLabel="Close the sidebar"
      expandLabel="Open the sidebar"
      renderLink={(href) => <a href={`#${href}`} />}
    />
  )
}
