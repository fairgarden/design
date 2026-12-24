import type { Metadata } from 'next'
import { Accordion, AccordionItem } from '@fairgarden/design/disclosure/accordion'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import styles from '../states.module.css'

export const metadata: Metadata = { title: 'States: alone', robots: { index: false, follow: false } }

/** An Accordion with nothing beside it: no other component on the page listens for a press ending (../test.ts). */
export default function Page() {
  return (
    <ClientProvider locale="en-US">
      <main className={styles.cases}>
        <Accordion glyph="plusminus">
          <AccordionItem title="Hours">Open dawn to dusk.</AccordionItem>
        </Accordion>
      </main>
    </ClientProvider>
  )
}
