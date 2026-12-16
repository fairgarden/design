import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'

import { EditableTable } from '../src/data/editable-table/index.ts'
import { AccountMenu } from '../src/navigation/account-menu/index.ts'
import { NotificationMenu } from '../src/navigation/notification-menu/index.ts'
import { SidebarNav } from '../src/navigation/sidebar-nav/index.ts'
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
