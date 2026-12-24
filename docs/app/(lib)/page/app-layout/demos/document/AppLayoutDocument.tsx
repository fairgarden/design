'use client'

import * as React from 'react'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import {
  TableOfContents,
  useActiveHeading,
} from '@fairgarden/design/navigation/table-of-contents'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import type from '@fairgarden/design/utils/type.module.css'
import { rules } from './rules'
import styles from './document.module.css'

const pages = [
  {
    title: 'In force',
    items: [
      { title: 'Garden rules', href: '/rules' },
      { title: 'Committees', href: '/rules/committees' },
      { title: 'Earlier versions', href: '/rules/versions' },
    ],
  },
]

const ids = rules.map(({ id }) => id)

/** The document's contents, the part in view marked: a column from 1440 px, one line over the page below. */
function Contents() {
  const active = useActiveHeading(ids)
  return <TableOfContents items={rules} activeId={active} label="Contents" />
}

/** A page that is a document, with its contents in the `toc` slot. */
export function AppLayoutDocument() {
  return (
    <AppLayout
      preset="tide"
      mainId="document-main"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={`${type.typeKicker} ${styles.wordmark}`}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref="/rules"
          drawer={<AppLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav items={pages} currentPath="/rules" label="Rules" />}
      toc={<Contents />}
    >
      <article className={styles.page}>
        <h1 className={type.typeH2}>Garden rules</h1>
        {rules.map(({ id, title, level, text }) => {
          const Heading = level === 2 ? 'h2' : 'h3'
          return (
            <section key={id} className={styles.rule}>
              <Heading id={id} className={level === 2 ? type.typeItemhead : type.typeSubhead}>
                {title}
              </Heading>
              <p className={type.typeBody}>{text}</p>
            </section>
          )
        })}
      </article>
    </AppLayout>
  )
}
