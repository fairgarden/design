'use client'

import * as React from 'react'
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
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'

export function DialogBasic() {
  const [open, setOpen] = React.useState(false)
  const [email, setEmail] = React.useState('')

  const finish = () => {
    setEmail('')
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen} disablePointerDismissal>
      <DialogTrigger>Invite a Member</DialogTrigger>
      <DialogPopup>
        <DialogTopBar>
          <DialogTitle>Invite a member</DialogTitle>
          <DialogClose label="Close" />
        </DialogTopBar>
        <DialogBody>
          <Form id="invite" onFormSubmit={finish}>
            <Field name="email">
              <FieldLabel>Email Address</FieldLabel>
              <Input type="email" required value={email} onValueChange={setEmail} />
              <FieldError>Enter an email address, such as name@example.org.</FieldError>
            </Field>
          </Form>
        </DialogBody>
        <DialogActions>
          <Button type="submit" form="invite" variant="solid">
            Send Invitation
          </Button>
          <Button onClick={finish}>Cancel</Button>
        </DialogActions>
      </DialogPopup>
    </Dialog>
  )
}
