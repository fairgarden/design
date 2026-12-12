'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import {
  IndexRow,
  IndexRowMeta,
  IndexRows,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/content/index-rows'
import { Alert } from '@fairgarden/design/feedback/alert'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@fairgarden/design/overlays/menu'
import { DocsLayout, DocsLayoutDrawer } from '@fairgarden/design/page/docs-layout'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './work-days.module.css'

const pages = [
  {
    title: 'Your plot',
    items: [
      { title: 'Work days', href: '/plot' },
      { title: 'Waitlist', href: '/plot/waitlist' },
      { title: 'Plot agreement', href: '/plot/agreement' },
    ],
  },
  {
    title: 'Shared',
    items: [
      { title: 'Tool shed', href: '/plot/tools' },
      { title: 'Seed library', href: '/plot/seeds' },
    ],
  },
]

const days = [
  { title: 'Turn the compost', date: '2026-07-04', label: 'Saturday, July 4', place: 'North gate' },
  { title: 'Mend the water points', date: '2026-07-11', label: 'Saturday, July 11', place: 'Beds 12 to 30' },
  { title: 'Seed swap', date: '2026-07-18', label: 'Saturday, July 18', place: 'Tool shed' },
]

/**
 * An app's page, as the guidelines put one together: its own page ground,
 * one bar, its pages in the sidebar, and what the page is for straight on
 * the ground. Nothing is boxed, since nothing here is one of several things
 * to pick from by its picture. The one solid Button is the next step.
 */
export function GuidelinesApp() {
  return (
    <DocsLayout
      preset="meadow"
      mainId="app-main"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={`${type.typeKicker} ${styles.wordmark}`}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref="/plot"
          search={
            <Menu>
              <MenuTrigger variant="outline" size="sm">
                Account
              </MenuTrigger>
              <MenuPopup>
                <MenuItem>Your details</MenuItem>
                <MenuItem>Sign out</MenuItem>
              </MenuPopup>
            </Menu>
          }
          drawer={<DocsLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav items={pages} currentPath="/plot" label="Your plot" />}
    >
      <div className={styles.page}>
        <header className={styles.header}>
          <h1 className={type.typeH2}>Work days</h1>
          <p className={type.typeLead}>Each plot gives two mornings a season. You have given one.</p>
        </header>
        <Alert status="info" statusLabel="Information" title="The north gate is locked until June.">
          Come in by the tool shed.
        </Alert>
        <IndexRows kind="article" render={<div />}>
          <IndexRowsList>
            {days.map(({ title, date, label, place }) => (
              <IndexRow key={date}>
                <IndexRowMeta>
                  <time dateTime={date}>{label}</time>
                </IndexRowMeta>
                <IndexRowTitle render={<h2 />}>
                  <IndexRowTitleLink href={`/plot/days/${date}`}>{title}</IndexRowTitleLink>
                </IndexRowTitle>
                <p className={type.typeBodyUi}>{place}</p>
              </IndexRow>
            ))}
          </IndexRowsList>
        </IndexRows>
        <div>
          <Button variant="solid">Offer a Morning</Button>
        </div>
      </div>
    </DocsLayout>
  )
}
