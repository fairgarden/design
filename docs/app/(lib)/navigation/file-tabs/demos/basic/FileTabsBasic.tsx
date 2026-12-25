'use client'

import {
  FileTabs,
  FileTabsList,
  FileTabsPanel,
} from '@fairgarden/design/navigation/file-tabs'
import { useState } from 'react'
import styles from './basic.module.css'

const pages: Record<string, string> = {
  Lease: 'Plot 14 is leased from March 1 to November 30.',
  Rules: 'Water in the early morning or the evening.',
}
const tabs = Object.keys(pages).map((id) => ({ id, name: id }))

export function FileTabsBasic() {
  const [tab, setTab] = useState('Lease')

  return (
    <FileTabs
      tabs={tabs}
      value={tab}
      onValueChange={setTab}
      className={styles.box}
    >
      <FileTabsList aria-label="Lease packet" />
      <FileTabsPanel>
        <p className={styles.page}>{pages[tab]}</p>
      </FileTabsPanel>
    </FileTabs>
  )
}
