'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { EditableTable, type EditableTableColumn } from '@fairgarden/design/data/editable-table'
import { ToastProvider, useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Select } from '@fairgarden/design/forms/select'
import { AccountMenu, AccountMenuAction, AccountMenuLink, AccountMenuLinks } from '@fairgarden/design/navigation/account-menu'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav } from '@fairgarden/design/navigation/sidebar-nav'
import {
  Dialog,
  DialogActions,
  DialogBody,
  DialogClose,
  DialogPopup,
  DialogTitle,
  DialogTopBar,
  DialogTrigger,
} from '@fairgarden/design/overlays/dialog'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './members.module.css'

const pages = [
  {
    title: 'People',
    items: [
      { title: 'Members', href: '/garden/members' },
      { title: 'Waitlist', href: '/garden/waitlist' },
    ],
  },
  {
    title: 'Garden',
    items: [
      { title: 'Work days', href: '/garden/days' },
      { title: 'Budget', href: '/garden/budget' },
    ],
  },
]

interface Member {
  id: string
  name: string
  bed: string
  dues: number | null
  volunteer: boolean
}

const beds = [
  { value: 'A', label: 'Bed A' },
  { value: 'B', label: 'Bed B' },
  { value: 'C', label: 'Bed C' },
]

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const columns: EditableTableColumn<Member>[] = [
  { key: 'name', header: 'Name', editor: 'text', required: true },
  { key: 'bed', header: 'Bed', editor: { type: 'select', options: beds } },
  {
    key: 'dues',
    header: 'Dues Paid',
    editor: 'number',
    numeric: true,
    format: ({ dues }) => (dues == null ? '—' : dollars.format(dues)),
  },
  { key: 'volunteer', header: 'Volunteer', editor: 'checkbox' },
]

const joined: Member[] = [
  { id: '1', name: 'Maya Ortiz', bed: 'A', dues: 20, volunteer: true },
  { id: '2', name: 'Sam Lee', bed: 'B', dues: 25, volunteer: false },
  { id: '3', name: 'Ana Díaz', bed: 'A', dues: null, volunteer: true },
  { id: '4', name: 'Kofi Mensah', bed: 'C', dues: 20, volunteer: false },
]

/** An app has one ToastProvider, in its layout. */
export function MembersPage() {
  return (
    <ToastProvider
      label="Notifications"
      closeLabel="Close"
      statusLabels={{ info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error' }}
    >
      <Members />
    </ToastProvider>
  )
}

/**
 * A list somebody keeps, on an app's page. Each value is edited where it
 * stands, and a new member is added in a dialog, which keeps what was typed
 * until it is saved or cancelled.
 */
function Members() {
  const [members, setMembers] = React.useState(joined)
  const [adding, setAdding] = React.useState(false)
  const toasts = useToastManager()

  const add = (values: Record<string, unknown>) => {
    const name = String(values.name).trim()
    setMembers((was) => [...was, { id: crypto.randomUUID(), name, bed: String(values.bed), dues: null, volunteer: false }])
    setAdding(false)
    toasts.add({ title: `${name} added` })
  }

  return (
    <AppLayout
      preset="heather"
      mainId="members"
      skipLabel="Skip to main content"
      header={
        <NavigationBar
          wide
          skipLabel={null}
          logo={<span className={type.typeKicker}>Community Garden</span>}
          logoLabel="Community Garden home"
          logoHref="/garden"
          search={
            <AccountMenu label="Account" name="Maya Ortiz">
              <AccountMenuLinks>
                <AccountMenuLink href="/account">Your account</AccountMenuLink>
                <AccountMenuAction>Sign out</AccountMenuAction>
              </AccountMenuLinks>
            </AccountMenu>
          }
          drawer={<AppLayoutDrawer label="Menu" closeLabel="Close" />}
        />
      }
      sidebar={<SidebarNav items={pages} currentPath="/garden/members" label="Community Garden" />}
    >
      <div className={styles.page}>
        <header className={styles.header}>
          <h1 className={type.typeH2}>Members</h1>
          <p className={type.typeLead}>Everybody with a plot this season.</p>
        </header>

        {/* Over the list, which grows. */}
        <div>
          <Dialog open={adding} onOpenChange={setAdding} disablePointerDismissal>
            <DialogTrigger variant="solid">Add a Member</DialogTrigger>
            <DialogPopup>
              <DialogTopBar>
                <DialogTitle>Add a member</DialogTitle>
                <DialogClose label="Close" />
              </DialogTopBar>
              <DialogBody>
                <Form id="add-member" onFormSubmit={add}>
                  <Field name="name">
                    <FieldLabel>Name</FieldLabel>
                    <Input required autoComplete="off" />
                    <FieldError>Enter their name.</FieldError>
                  </Field>
                  <Field name="bed">
                    <FieldLabel nativeLabel={false}>Bed</FieldLabel>
                    <Select items={beds} required placeholder="Choose a bed…" />
                    <FieldError>Choose a bed.</FieldError>
                  </Field>
                </Form>
              </DialogBody>
              <DialogActions>
                <Button type="submit" form="add-member" variant="solid">
                  Add Member
                </Button>
                <Button onClick={() => setAdding(false)}>Cancel</Button>
              </DialogActions>
            </DialogPopup>
          </Dialog>
        </div>

        <EditableTable
          caption="Members, 2027 season"
          rows={members}
          getRowKey={(member) => member.id}
          rowHeader="name"
          columns={columns}
          onRowChange={(next) => setMembers((was) => was.map((member) => (member.id === next.id ? next : member)))}
          filterLabel="Find a member"
          emptyText={(query) => `No members match “${query}”.`}
          editCellLabel={(column, member) => `Edit ${column.toLowerCase()}, ${member}`}
          editLabel={(member) => `Edit ${member}`}
          saveLabel="Save"
          cancelLabel="Cancel"
          closeLabel="Close"
        />
      </div>
    </AppLayout>
  )
}
