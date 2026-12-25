'use client'

import { DockedPanel } from '@fairgarden/design/overlays/docked-panel'
import { Button } from '@fairgarden/design/actions/button'
import { useState } from 'react'

export function DockedPanelBasic() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>Show Notes</Button>
      <DockedPanel
        open={open}
        onOpenChange={setOpen}
        title="Notes on Bed A"
        closeLabel="Close"
      >
        <p>Water in the early morning.</p>
      </DockedPanel>
    </>
  )
}
