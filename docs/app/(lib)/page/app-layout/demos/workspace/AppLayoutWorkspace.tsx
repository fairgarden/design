'use client'

import * as React from 'react'
import { Menu as BaseMenu } from '@base-ui/react/menu'
import { Button } from '@fairgarden/design/actions/button'
import { Icon } from '@fairgarden/design/foundations/icon'
import {
  FileTabs,
  FileTabsControl,
  FileTabsList,
  FileTabsPanel,
} from '@fairgarden/design/navigation/file-tabs'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@fairgarden/design/overlays/menu'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './workspace.module.css'

const pages = [
  {
    title: 'Shared',
    items: [
      { title: 'Seed library', href: '/garden/seeds' },
      { title: 'Tool shed', href: '/garden/tools' },
      { title: 'Work days', href: '/garden/days' },
    ],
  },
  {
    title: 'Your plot',
    items: [
      { title: 'Plot agreement', href: '/garden/agreement' },
      { title: 'Your details', href: '/garden/details' },
    ],
  },
]

const documents = [
  { id: 'Borrowing', text: 'Take up to five seed packets a season; return a packet of saved seed if you can.' },
  { id: 'Returns', text: 'Dry saved seed for two weeks, then label it with the plant and the year.' },
]

/** What there is to do with a document, in a ⋮ that hangs in the page's safe margin. */
function MoreActions({ document }: { document: string }) {
  return (
    <Menu>
      <BaseMenu.Trigger render={<FileTabsControl />} aria-label="More actions">
        <Icon name="more_vert" size="tag" weight="interactive" />
      </BaseMenu.Trigger>
      <MenuPopup align="end">
        <MenuItem onClick={() => window.print()}>Print {document}</MenuItem>
        <MenuItem icon="download">Download {document} (PDF)</MenuItem>
      </MenuPopup>
    </Menu>
  )
}

/**
 * A page of an app: the bar, the app's pages in the sidebar (below 1024 px
 * in the drawer), and the page between two equal margins, straight on the
 * app's own ground. What hangs off a part of it, such as this document's
 * ⋮, sits in the margin.
 */
export function AppLayoutWorkspace() {
  const [selected, setSelected] = React.useState(documents[0].id)
  const current = documents.find(({ id }) => id === selected) ?? documents[0]
  return (
    <AppLayout
      preset="heather"
      mainId="workspace-main"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={`${type.typeKicker} ${styles.wordmark}`}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref="/garden"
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
          drawer={<AppLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav items={pages} currentPath="/garden/seeds" label="Garden" />}
    >
      <div className={styles.page}>
        <header className={styles.header}>
          <h1 className={type.typeH2}>Seed library</h1>
          <p className={type.typeLead}>Beans, squash, calendula and six heirloom tomatoes, by the north gate.</p>
        </header>
        <FileTabs
          tabs={documents.map(({ id }) => ({ id, name: id }))}
          value={selected}
          onValueChange={setSelected}
          controls={<MoreActions document={selected} />}
          className={styles.document}
        >
          <FileTabsList aria-label="How it works" />
          <FileTabsPanel>
            <p className={`${type.typeBodyUi} ${styles.text}`}>{current.text}</p>
          </FileTabsPanel>
        </FileTabs>
        <div>
          <Button variant="solid">Borrow Seeds</Button>
        </div>
      </div>
    </AppLayout>
  )
}
