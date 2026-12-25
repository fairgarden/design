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
  AlertDialogTrigger,
} from '@fairgarden/design/overlays/alert-dialog'
import {
  Dialog,
  DialogActions,
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogEyebrow,
  DialogPopup,
  DialogTitle,
  DialogTopBar,
  DialogTrigger,
} from '@fairgarden/design/overlays/dialog'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import styles from './rename.module.css'

/**
 * A rename task: a Form in the body, sent by the first of the actions. What
 * was typed is there again after Escape or the X, and goes with Cancel. The
 * destructive action, Delete Trail, is a `destructive` text Button that opens
 * an alert over the dialog, whose confirm is red too.
 */
export function DialogRename() {
  const [name, setName] = React.useState('Ridge Loop')
  const [draft, setDraft] = React.useState(name)
  const [open, setOpen] = React.useState(false)
  const [deleted, setDeleted] = React.useState(false)

  return (
    <div className={styles.stack}>
      <Dialog open={open} onOpenChange={setOpen} disablePointerDismissal>
        <DialogTrigger variant="outline" disabled={deleted}>
          Rename Trail
        </DialogTrigger>
        <DialogPopup>
          <DialogTopBar>
            <DialogEyebrow>Trail 12</DialogEyebrow>
            <DialogTitle>Rename Trail</DialogTitle>
            <DialogClose label="Close" />
          </DialogTopBar>
          <DialogBody>
            <DialogDescription>
              The new name shows on the map, the trailhead sign list and the printed guide.
            </DialogDescription>
            <Form
              id="rename-trail"
              onFormSubmit={() => {
                setName(draft)
                setOpen(false)
              }}
            >
              <Field name="name">
                <FieldLabel>Trail Name</FieldLabel>
                <Input required value={draft} onValueChange={setDraft} />
                <FieldError>Enter a name for the trail.</FieldError>
              </Field>
            </Form>
          </DialogBody>
          <DialogActions>
            <Button type="submit" form="rename-trail" variant="solid">
              Save Name
            </Button>
            <DialogClose
              render={
                <Button variant="outline" onClick={() => setDraft(name)}>
                  Cancel
                </Button>
              }
            />
            <AlertDialog>
              <AlertDialogTrigger variant="text" destructive>
                Delete Trail
              </AlertDialogTrigger>
              <AlertDialogPopup status="danger" statusLabel="Error">
                <AlertDialogBody>
                  <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    It leaves the map and the printed guide for everyone.
                  </AlertDialogDescription>
                </AlertDialogBody>
                <AlertDialogActions>
                  <Button
                    variant="solid"
                    destructive
                    onClick={() => {
                      setDeleted(true)
                      setOpen(false)
                    }}
                  >
                    Delete Trail
                  </Button>
                  <AlertDialogCancel>Keep Trail</AlertDialogCancel>
                </AlertDialogActions>
              </AlertDialogPopup>
            </AlertDialog>
          </DialogActions>
        </DialogPopup>
      </Dialog>
      {deleted ? (
        <Button variant="text" onClick={() => setDeleted(false)}>
          Restore Trail
        </Button>
      ) : null}
      <p className={styles.status} aria-live="polite">
        {deleted ? `Deleted ${name}.` : `Current name: ${name}`}
      </p>
    </div>
  )
}
