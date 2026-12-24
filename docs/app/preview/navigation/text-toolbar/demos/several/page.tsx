import type { Metadata } from 'next'
import { TextToolbarSeveral } from '@/app/(lib)/navigation/text-toolbar/demos/several/TextToolbarSeveral'
import styles from '@/app/preview/reading.module.css'

export const metadata: Metadata = { title: 'Text Toolbar: Several' }

export default function Page() {
  return (
    <div className={styles.page}>
      <TextToolbarSeveral />
    </div>
  )
}
