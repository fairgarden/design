import type { Metadata } from 'next'
import { DockedPanelBasic } from '@/app/(lib)/overlays/docked-panel/demos/basic/DockedPanelBasic'

export const metadata: Metadata = { title: 'Docked Panel: basic' }

export default function Page() {
  return (
    <div style={{ padding: 'var(--fgd-space-margin)' }}>
      <DockedPanelBasic />
    </div>
  )
}
