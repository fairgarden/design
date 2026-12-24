'use client'

import * as React from 'react'
import { Menu as BaseMenu } from '@base-ui/react/menu'
import { Button } from '@fairgarden/design/actions/button'
import { ScrollArea } from '@fairgarden/design/data/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '@fairgarden/design/data/table'
import { Skeleton, SkeletonGroup, SkeletonText } from '@fairgarden/design/feedback/skeleton'
import { Icon } from '@fairgarden/design/foundations/icon'
import { FileTabs, FileTabsControl, FileTabsList, FileTabsPanel } from '@fairgarden/design/navigation/file-tabs'
import { NavigationBar, NavigationBarUtility, NavigationBarUtilityLink } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import { TableOfContents } from '@fairgarden/design/navigation/table-of-contents'
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@fairgarden/design/overlays/menu'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import styles from './cases.module.css'

export type HeaderCase = 'bar' | 'none' | 'utility'

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const pages = [{ title: 'Pages', items: [{ title: 'Long page', href: '#long' }, { title: 'Next page', href: '#next' }] }]
const items = [{ id: 'one', title: 'One', level: 2 as const }, { id: 'two', title: 'Two', level: 2 as const }]
const PARAGRAPH = 'The first beds were railroad ties filled with soil from a subway excavation. Tomatoes did well in it. Carrots did not, and nobody planted them again until the soil was replaced.'

/** A table, a row of tabs and a menu: each with a part that says it is visible, or is drawn elsewhere on the page. */
function Parts({ next }: { next: () => void }) {
  const [month, setMonth] = React.useState(months[0])
  return (
    <>
      <div>
        <Button variant="text" iconOnly icon="arrow_upward" disabled>
          Move Up
        </Button>
      </div>
      <Table strategy="scroll" scrollCue="Scroll for more months →">
        <TableHead>
          <TableRow>
            <TableHeaderCell>Bed</TableHeaderCell>
            {months.map((name) => (
              <TableHeaderCell key={name}>{name}</TableHeaderCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableHeaderCell>North gate</TableHeaderCell>
            {months.map((name) => (
              <TableCell key={name}>Rested</TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
      <ScrollArea kind="wide" label="Seasons">
        <div className={styles.wide}>Spring, summer, autumn and winter, side by side</div>
      </ScrollArea>
      <FileTabs
        tabs={months.map((name) => ({ id: name, name }))}
        value={month}
        onValueChange={setMonth}
        controls={
          <Menu>
            <BaseMenu.Trigger render={<FileTabsControl />} aria-label="More actions">
              <Icon name="more_vert" size="tag" weight="interactive" />
            </BaseMenu.Trigger>
            <MenuPopup align="end">
              <MenuItem>Print</MenuItem>
            </MenuPopup>
          </Menu>
        }
        className={styles.document}
      >
        <FileTabsList aria-label="Minutes" />
        <FileTabsPanel>
          <p className={styles.text}>{month}</p>
        </FileTabsPanel>
      </FileTabs>
      <Menu>
        <MenuTrigger variant="outline">Go To</MenuTrigger>
        <MenuPopup>
          <MenuItem onClick={next}>The next one</MenuItem>
        </MenuPopup>
      </Menu>
    </>
  )
}

/**
 * Two pages of an app. The next one is on its way from the press of a link
 * to it until the window hears `arrive`, or `back`, which calls it off: the
 * test says when, so nothing races it.
 */
export function Cases({ header, footer, tall, contents }: { header: HeaderCase; footer: boolean; tall: boolean; contents: boolean }) {
  const [page, setPage] = React.useState<'long' | 'next'>('long')
  const [waiting, setWaiting] = React.useState(false)
  const next = () => setWaiting(true)
  React.useEffect(() => {
    const arrive = () => {
      setPage('next')
      setWaiting(false)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    const back = () => setWaiting(false)
    window.addEventListener('arrive', arrive)
    window.addEventListener('back', back)
    return () => {
      window.removeEventListener('arrive', arrive)
      window.removeEventListener('back', back)
    }
  }, [])
  const link = (words: string) => (
    <a
      href="#next"
      onClick={(event) => {
        event.preventDefault()
        next()
      }}
    >
      {words}
    </a>
  )
  const shown = waiting || page === 'next' ? 'next' : 'long'
  return (
    <AppLayout
      mainId="cases-main"
      skipLabel="Skip to main content"
      className={header === 'utility' ? styles.utility : undefined}
      header={
        header === 'none' ? undefined : (
          <NavigationBar
            wide
            skipLabel={null}
            logo={<span>Cases</span>}
            logoLabel="Cases home"
            search={<Button size="sm">Account</Button>}
            drawer={<AppLayoutDrawer label="Menu" closeLabel="Close" />}
            utility={
              header === 'utility' ? (
                <NavigationBarUtility label="Utility">
                  <NavigationBarUtilityLink href="#map">Map</NavigationBarUtilityLink>
                </NavigationBarUtility>
              ) : undefined
            }
          />
        )
      }
      sidebar={<SidebarNav label="Pages" items={pages} currentPath={`#${shown}`} renderLink={(href) => <a href={href} onClick={(event) => (event.preventDefault(), next())} />} />}
      toc={contents && shown === 'next' ? waiting ? <Skeleton shape="box" height="var(--fgd-size-control-md)" /> : <TableOfContents items={items} label="Contents" /> : undefined}
      footer={footer ? <footer className={styles.footer}>The garden is open from eight until dusk.</footer> : undefined}
      pending={
        waiting ? (
          <div className={styles.page}>
            <h1>Next</h1>
            <a href="#trail">All pages</a>
            <SkeletonGroup label="Loading the next page…">
              <SkeletonText lines={tall ? 60 : 4} />
            </SkeletonGroup>
          </div>
        ) : undefined
      }
    >
      {page === 'next' ? (
        <div className={styles.page}>
          <h1>Next</h1>
          <a href="#first">The first link</a>
          {items.map(({ id, title }) => (
            <section key={id} className={styles.page}>
              <h2 id={id}>{title}</h2>
              <p>{PARAGRAPH}</p>
            </section>
          ))}
        </div>
      ) : (
        <div className={styles.page}>
          <h1>Long</h1>
          <p>{PARAGRAPH}</p>
          <p>{PARAGRAPH}</p>
          <p>{link('The next one, from near the top')}</p>
          <Parts next={next} />
          {Array.from({ length: 14 }, (_, index) => (
            <p key={index}>{PARAGRAPH}</p>
          ))}
          <p>{link('The next one, from the foot')}</p>
        </div>
      )}
    </AppLayout>
  )
}
