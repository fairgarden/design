'use client'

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
import { Button } from '@fairgarden/design/actions/button'
import { useState } from 'react'

export function AlertDialogBasic() {
  const [open, setOpen] = useState(false)

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger>Send Notice</AlertDialogTrigger>
      <AlertDialogPopup status="warning" statusLabel="Warning">
        <AlertDialogBody>
          <AlertDialogTitle>Send the closure notice?</AlertDialogTitle>
          <AlertDialogDescription>
            It goes to 240 members by email, and can’t be called back.
          </AlertDialogDescription>
        </AlertDialogBody>
        <AlertDialogActions>
          <Button variant="solid" onClick={() => setOpen(false)}>
            Send Notice
          </Button>
          <AlertDialogCancel>Keep Draft</AlertDialogCancel>
        </AlertDialogActions>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
