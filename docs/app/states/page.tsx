import type { Metadata } from 'next'
import { ToastProvider } from '@fairgarden/design/feedback/toast'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { StatesCases } from './StatesCases'

export const metadata: Metadata = { title: 'States', robots: { index: false, follow: false } }

/** What no demo shows of hover, pressed, focus and print (test.ts). It isn't linked from the docs. */
export default function Page() {
  return (
    <ClientProvider locale="en-US">
      <ToastProvider label="Notifications" closeLabel="Close" statusLabels={{ info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error' }}>
        <StatesCases />
      </ToastProvider>
    </ClientProvider>
  )
}
