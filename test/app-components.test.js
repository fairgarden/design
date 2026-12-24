import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { EditableTable } from '../src/data/editable-table/index.ts'
import { AccountMenu } from '../src/navigation/account-menu/index.ts'
import { NotificationMenu } from '../src/navigation/notification-menu/index.ts'
import { NavigationBar } from '../src/navigation/navigation-bar/index.ts'
import { SidebarNav } from '../src/navigation/sidebar-nav/index.ts'
import { AppLayout, AppLayoutDrawer } from '../src/page/app-layout/index.ts'
import { ClientProvider } from '../src/utils/ClientProvider.tsx'

test('the account menu is an avatar button named by its label', () => {
  const html = render(h(AccountMenu, { label: 'Account', name: 'Maya Ortiz' }))
  assert.match(html, /<button[^>]*aria-label="Account"/)
  // The panel renders only when open; the person glyph stands in for a photo.
  assert.match(html, /<svg/)
})

test('the bell says its count in words, the digits in the locale', () => {
  const html = render(
    h(ClientProvider, { locale: 'bn' }, h(NotificationMenu, { label: 'Notifications', count: 3, countLabel: (n) => `${n} unread` }))
  )
  assert.match(html, /Notifications/)
  assert.match(html, /aria-hidden="true">৩</)
  assert.match(html, /3 unread/)
  // No count, no pill.
  assert.doesNotMatch(render(h(NotificationMenu, { label: 'Notifications', count: 0, countLabel: 'x' })), /unread|aria-hidden="true">0/)
})

const pages = [
  {
    title: 'Members',
    items: [
      { title: 'Directory', href: '/members', icon: 'person', count: 12 },
      { title: 'Applications', href: '/applications', count: 3, status: 'warning', statusLabel: 'Needs review' },
    ],
  },
]

test('the sidebar rail keeps each page named, its button says what it does', () => {
  const words = { label: 'Workspace', rail: true, collapseLabel: 'Close the sidebar', expandLabel: 'Open the sidebar' }
  const open = render(h(SidebarNav, { ...words, items: pages, countLabel: (n) => `${n} new` }))
  assert.match(open, /aria-expanded="true"/)
  assert.match(open, /Close the sidebar/)
  assert.match(open, /12 new/)
  assert.match(open, /aria-label="Needs review"/)

  const rail = render(h(SidebarNav, { ...words, items: pages, collapsed: true }))
  assert.match(rail, /aria-expanded="false"/)
  assert.match(rail, /Open the sidebar/)
  // The titles stay the links' names; a page without an icon shows its first letter.
  assert.match(rail, /Directory/)
  assert.match(rail, /aria-hidden="true">A</)
  // The group's heading gives way to the list's own name.
  assert.match(rail, /<ul[^>]*aria-label="Members"/)
})

test('an editable table shows every row, a filter when asked, and names each cell edit', () => {
  const rows = [
    { id: '1', name: 'Maya Ortiz', dues: 20, active: true },
    { id: '2', name: 'Sam Lee', dues: 25, active: false },
  ]
  const html = render(
    h(EditableTable, {
      caption: 'Members',
      rows,
      getRowKey: (row) => row.id,
      rowHeader: 'name',
      columns: [
        { key: 'name', header: 'Name', editor: 'text', required: true },
        { key: 'dues', header: 'Dues', editor: 'number', numeric: true },
        { key: 'active', header: 'Active', editor: 'checkbox' },
      ],
      onRowChange: () => {},
      filterLabel: 'Find a member',
      emptyText: (query) => `No members match ${query}`,
      editCellLabel: (column, row) => `Edit ${column}, ${row}`,
      editLabel: (row) => `Edit ${row}`,
      saveLabel: 'Save',
      cancelLabel: 'Cancel',
      closeLabel: 'Close',
    })
  )
  assert.match(html, /Find a member/)
  assert.match(html, /Edit Dues, Sam Lee/)
  assert.match(html, /Edit Maya Ortiz/)
  assert.equal(html.match(/<tr/g)?.length, 3)
})

/** An app's page in its frame, by the class names of its parts. */
const framed = (props, page = 'The page') =>
  render(
    h(
      AppLayout,
      {
        skipLabel: 'Skip to the page',
        header: h(NavigationBar, { wide: true, skipLabel: null, logo: 'Garden', logoLabel: 'Garden home', drawer: h(AppLayoutDrawer, { label: 'Menu', closeLabel: 'Close' }) }),
        sidebar: h(SidebarNav, { label: 'Workspace', items: pages }),
        ...props,
      },
      page
    )
  )

test('an app layout has one skip link, to its page, and the width it is told', () => {
  const html = framed({ mainId: 'here' })
  assert.equal(html.match(/href="#here"[^>]*>Skip to the page</g).length, 1)
  assert.match(html, /<main [^>]*id="here"/)
  assert.match(html, /widthText/)
  assert.match(framed({ width: 'wide' }), /widthWide/)
  assert.match(framed({ width: 'step', sidebar: undefined, header: undefined }), /widthStep/)
})

test('an app layout’s menu has a link to the sidebar and one back, for where there is no JavaScript', () => {
  const html = framed()
  const [, sidebar] = html.match(/<div id="([^"]+)" class="sidebar"/)
  assert.match(html, new RegExp(`<a href="#${sidebar}"[^>]*class="menuLink menuOpen"[^>]*>.*?Menu<`))
  // Closing goes to a target of its own, beside it, and not to a place in the page.
  assert.match(html, new RegExp(`<span id="${sidebar}-closed" class="closed"></span><a href="#${sidebar}-closed"[^>]*class="menuLink menuClose"[^>]*>.*?Close<`))
  // With no sidebar there is nowhere for either to go.
  assert.doesNotMatch(framed({ sidebar: undefined }), /menuLink/)
})

test('an app layout has a place for a docked panel, empty and no box until there is one, and out of reach with the page being left', () => {
  assert.match(framed(), /<\/main><div class="panelPlace"><\/div>/)
  // Last in the frame: after the page, and after its contents.
  assert.match(framed({ toc: 'The contents' }), /class="toc">The contents<\/div><div class="panelPlace"><\/div>/)
  assert.match(framed({ pending: 'The next page' }), /<div class="panelPlace leaving" inert=""><\/div>/)
})

test('the page being left stays under what stands in for the next, out of reach', () => {
  const there = framed()
  assert.match(there, /<div class="content">The page</)
  assert.doesNotMatch(there, /inert|class="pending"/)
  const waiting = framed({ pending: 'The next page' })
  assert.match(waiting, /<div class="content leaving" inert="">The page</)
  assert.match(waiting, /<div class="pending"><div class="standIn">The next page</)
  assert.doesNotMatch(framed({ pending: false }), /inert|class="pending"/)
})
