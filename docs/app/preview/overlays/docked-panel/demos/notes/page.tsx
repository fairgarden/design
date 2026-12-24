import type { Metadata } from 'next'
import { DockedPanelNotes } from '@/app/(lib)/overlays/docked-panel/demos/notes/DockedPanelNotes'
import { ToastProvider } from '@fairgarden/design/feedback/toast'
import styles from '@/app/preview/reading.module.css'

export const metadata: Metadata = { title: 'Docked Panel: Beside a list' }

export default function Page() {
  return (
    <ToastProvider label="Notifications" closeLabel="Close" statusLabels={{ info: 'Information', success: 'Success', warning: 'Warning', danger: 'Error' }}>
      <div className={styles.page}>
        <DockedPanelNotes />
      </div>
    </ToastProvider>
  )
}
