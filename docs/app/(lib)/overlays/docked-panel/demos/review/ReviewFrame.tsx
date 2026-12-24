'use client'

import * as React from 'react'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import { TableOfContents, useActiveHeading } from '@fairgarden/design/navigation/table-of-contents'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import type from '@fairgarden/design/utils/type.module.css'
import { articles } from './amendment'
import styles from './review.module.css'

const pages = [
  {
    title: 'In force',
    items: [
      { title: 'Bylaws', href: '#bylaws' },
      { title: 'Committees', href: '#committees' },
    ],
  },
  {
    title: 'Being changed',
    items: [{ title: 'Spring amendment', href: '#amendment', count: 3 }],
  },
]

const contents = [...articles.map(({ id, title }) => ({ id, title, level: 2 as const })), { id: 'said', title: 'What people said', level: 2 as const }]
const ids = contents.map(({ id }) => id)

function Contents() {
  const active = useActiveHeading(ids)
  return <TableOfContents items={contents} activeId={active} label="Contents" />
}

/** The app round the page: its bar, its pages, and the contents of a page that is a document. */
export function ReviewFrame({ document, children }: { document: boolean; children: React.ReactNode }) {
  return (
    <AppLayout
      mainId="review-main"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={`${type.typeKicker} ${styles.wordmark}`}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref="#bylaws"
          drawer={<AppLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav items={pages} currentPath="#amendment" label="Garden" countLabel={(count) => `${count} articles`} />}
      toc={document ? <Contents /> : undefined}
    >
      {children}
    </AppLayout>
  )
}
