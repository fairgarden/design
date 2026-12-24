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
import { Menu, MenuItem, MenuPopup, MenuTrigger } from '@fairgarden/design/overlays/menu'
import styles from './source.module.css'

/** Two alerts without a trigger of their own: a form's submit button that asks first, and a menu item. */
export function AlertDialogSource() {
  const [closing, setClosing] = React.useState(false)
  const [archiving, setArchiving] = React.useState(false)
  const [log, setLog] = React.useState('The trail is open.')
  const submit = React.useRef<HTMLButtonElement>(null)
  const more = React.useRef<HTMLButtonElement>(null)

  return (
    <div className={styles.stack}>
      <div className={styles.row}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            setClosing(true)
          }}
        >
          <Button ref={submit} type="submit" aria-haspopup="dialog" aria-expanded={closing}>
            Close Trail
          </Button>
        </form>
        <Menu>
          <MenuTrigger ref={more} iconOnly icon="more_horiz">
            Trail Actions
          </MenuTrigger>
          <MenuPopup>
            <MenuItem onClick={() => setLog('Copied the link.')}>Copy link</MenuItem>
            <MenuItem onClick={() => setArchiving(true)}>Archive…</MenuItem>
          </MenuPopup>
        </Menu>
      </div>

      <AlertDialog open={closing} onOpenChange={setClosing} source={submit}>
        <AlertDialogPopup status="warning" statusLabel="Warning">
          <AlertDialogBody>
            <AlertDialogTitle>Close Ridge Loop?</AlertDialogTitle>
            <AlertDialogDescription>Its page says so until you open it again.</AlertDialogDescription>
          </AlertDialogBody>
          <AlertDialogActions>
            <Button
              variant="solid"
              onClick={() => {
                setClosing(false)
                setLog('Closed Ridge Loop.')
              }}
            >
              Close Ridge Loop
            </Button>
            <AlertDialogCancel>Keep It Open</AlertDialogCancel>
          </AlertDialogActions>
        </AlertDialogPopup>
      </AlertDialog>

      <AlertDialog open={archiving} onOpenChange={setArchiving} source={more}>
        <AlertDialogPopup status="warning" statusLabel="Warning">
          <AlertDialogBody>
            <AlertDialogTitle>Archive Ridge Loop?</AlertDialogTitle>
            <AlertDialogDescription>It leaves the map, and its reports stay.</AlertDialogDescription>
          </AlertDialogBody>
          <AlertDialogActions>
            <Button
              variant="solid"
              onClick={() => {
                setArchiving(false)
                setLog('Archived Ridge Loop.')
              }}
            >
              Archive Ridge Loop
            </Button>
            <AlertDialogCancel>Keep on the Map</AlertDialogCancel>
          </AlertDialogActions>
        </AlertDialogPopup>
      </AlertDialog>

      <p className={styles.status} role="status">
        {log}
      </p>
    </div>
  )
}
