import type { Metadata } from 'next'
import { AnnotatedTextRules } from '@/app/(lib)/content/annotated-text/demos/rules/AnnotatedTextRules'
import styles from '@/app/preview/reading.module.css'

export const metadata: Metadata = { title: 'Annotated Text: Your own paragraphs' }

export default function Page() {
  return (
    <div className={styles.page}>
      <AnnotatedTextRules />
    </div>
  )
}
