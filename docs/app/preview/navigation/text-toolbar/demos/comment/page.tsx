import type { Metadata } from 'next'
import { TextToolbarComment } from '@/app/(lib)/navigation/text-toolbar/demos/comment/TextToolbarComment'
import styles from '@/app/preview/reading.module.css'

export const metadata: Metadata = { title: 'Text Toolbar: One thing to do' }

export default function Page() {
  return (
    <div className={styles.page}>
      <TextToolbarComment />
    </div>
  )
}
