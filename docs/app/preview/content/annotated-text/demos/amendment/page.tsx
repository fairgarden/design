import type { Metadata } from 'next'
import { AnnotatedTextAmendment } from '@/app/(lib)/content/annotated-text/demos/amendment/AnnotatedTextAmendment'
import styles from '@/app/preview/reading.module.css'

export const metadata: Metadata = { title: 'Annotated Text: Commenting on an amendment' }

export default function Page() {
  return (
    <div className={styles.page}>
      <AnnotatedTextAmendment />
    </div>
  )
}
