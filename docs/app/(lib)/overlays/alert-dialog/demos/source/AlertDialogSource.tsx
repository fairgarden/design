'use client'

import * as React from 'react'
import { Button } from '@fairgarden/design/actions/button'
import {
  AlertDialog,
  AlertDialogActions,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogTitle,
} from '@fairgarden/design/overlays/alert-dialog'
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from '@fairgarden/design/overlays/menu'
import styles from './source.module.css'

/** Two alerts without a trigger of their own: a form's submit button that asks first, and a menu item. */
export function AlertDialogSource() {
  const [sending, setSending] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)
  const [log, setLog] = React.useState('The report is a draft.')
  const submit = React.useRef<HTMLButtonElement>(null)
  const more = React.useRef<HTMLButtonElement>(null)

  return (
    <div className={styles.stack}>
      <div className={styles.row}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setSending(true)
          }}
        >
          <Button ref={submit} type="submit" aria-haspopup="dialog" aria-expanded={sending}>
            Send Report
          </Button>
        </form>
        <Menu>
          <MenuTrigger ref={more} iconOnly icon="more_horiz">
            Report Actions
          </MenuTrigger>
          <MenuPopup>
            <MenuItem onClick={() => setLog('Copied the link.')}>Copy link</MenuItem>
            <MenuSeparator />
            <MenuItem destructive onClick={() => setDeleting(true)}>
              Delete report…
            </MenuItem>
          </MenuPopup>
        </Menu>
      </div>

      <AlertDialog open={sending} onOpenChange={setSending} source={submit}>
        <AlertDialogPopup status="warning" statusLabel="Warning">
          <AlertDialogBody>
            <AlertDialogTitle>Send the survey report?</AlertDialogTitle>
            <AlertDialogDescription>It goes to the county by email, and can’t be called back.</AlertDialogDescription>
          </AlertDialogBody>
          <AlertDialogActions>
            <Button
              variant="solid"
              onClick={() => {
                setSending(false)
                setLog('Sent the report.')
              }}
            >
              Send Report
            </Button>
            <AlertDialogCancel>Keep Draft</AlertDialogCancel>
          </AlertDialogActions>
        </AlertDialogPopup>
      </AlertDialog>

      <AlertDialog open={deleting} onOpenChange={setDeleting} source={more}>
        <AlertDialogPopup status="danger" statusLabel="Error">
          <AlertDialogBody>
            <AlertDialogTitle>Delete the survey report?</AlertDialogTitle>
            <AlertDialogDescription>Nobody can bring it back.</AlertDialogDescription>
          </AlertDialogBody>
          <AlertDialogActions>
            <Button
              variant="solid"
              destructive
              onClick={() => {
                setDeleting(false)
                setLog('Deleted the report.')
              }}
            >
              Delete Report
            </Button>
            <AlertDialogCancel>Keep Report</AlertDialogCancel>
          </AlertDialogActions>
        </AlertDialogPopup>
      </AlertDialog>

      <p className={styles.status} role="status">
        {log}
      </p>
    </div>
  )
}
