'use client'

import { Button } from '@fairgarden/design/actions/button'
import { useToastManager } from '@fairgarden/design/feedback/toast'

export function ToastBasic() {
  const toasts = useToastManager()

  return (
    <Button onClick={() => toasts.add({ title: 'Trail saved' })}>
      Save Trail
    </Button>
  )
}
