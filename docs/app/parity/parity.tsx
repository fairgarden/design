import * as React from 'react'
import { Ground } from '@fairgarden/design/foundations/ground'
import type { FieldPreset, PageGroundPreset } from '@fairgarden/design/foundations/ground'
import { Email } from '@fairgarden/design/email/email'
import { Ground as EmailGround } from '@fairgarden/design/email/ground'
import { Section } from '@fairgarden/design/email/section'
import { emailResponse } from '@/components/emailResponse'
import styles from './parity.module.css'

/*
 * Parity: each email component looks as its web twin does. A component's
 * folder here (`app/parity/<component>/`) lists its cases (`cases.tsx`), a
 * web component and its email twin in the same scope, and serves them
 * twice: every web side on its page (`page.tsx`, `/parity/<component>`),
 * every email side in one email (`email/route.tsx`,
 * `/parity/<component>/email`, the HTML React Email renders), and again
 * for color print (`email/color`) and right to left (`email/rtl`). Each case
 * sits in a block marked `data-case`; its `test.ts` compares the two
 * (expectParity.ts). None of it is linked from the docs.
 */

/** How the test finds one element inside a case's block. */
export type Target = { role: 'button' | 'link' | 'heading'; name: string } | { text: string } | { testId: string }

/**
 * What is compared on a target: `paint` (the text's ink, the fill and the
 * edge), `type`, `decoration` (the text's underline), `box` (its size),
 * `text` (where the text sits in it), `hover` (paint and decoration while
 * hovered).
 */
export type Check = 'paint' | 'type' | 'box' | 'text' | 'hover' | 'decoration'

export interface ParityCase {
  /** The page ground both sides sit on, as a band. Default `paper`. */
  ground?: PageGroundPreset | 'night'
  /** A field both sides sit in, inside the band. */
  field?: FieldPreset
  web: () => React.ReactNode
  email: () => React.ReactNode
  /** `emailPrints`: what the web leaves out on paper, as it may be something to press, and an email prints, as it is a link. */
  targets: { web: Target; email: Target; checks: Check[]; emailPrints?: boolean }[]
}

export type ParityCases = Record<string, ParityCase>

/** A component's parity page: every case's web side, each in a band of its ground inset by the page margin. */
export function ParityPage({ cases }: { cases: ParityCases }) {
  return (
    <main>
      {Object.entries(cases).map(([id, parity]) => (
        <Ground key={id} preset={parity.ground ?? 'paper'} render={<div data-case={id} className={styles.case} />}>
          {parity.field ? (
            <Ground kind="field" preset={parity.field}>
              {parity.web()}
            </Ground>
          ) : (
            parity.web()
          )}
        </Ground>
      ))}
    </main>
  )
}

/**
 * A component's parity email: every case's email side, each in a band of its
 * ground with the column inside, rendered for `print` and in `dir`. The
 * right-to-left one keeps the English words, so it is the mirror image of
 * the other (../rtl/test.ts).
 */
export function parityEmail(cases: ParityCases, print: 'mono' | 'color' = 'mono', dir: 'ltr' | 'rtl' = 'ltr') {
  return emailResponse(
    <Email preview="Parity" print={print} lang="en" dir={dir}>
      {Object.entries(cases).map(([id, parity]) => (
        <div key={id} data-case={id}>
          <EmailGround preset={parity.ground ?? 'paper'}>
            <Section density="compact">
              {parity.field ? (
                <EmailGround kind="field" preset={parity.field}>
                  {parity.email()}
                </EmailGround>
              ) : (
                parity.email()
              )}
            </Section>
          </EmailGround>
        </div>
      ))}
    </Email>
  )
}
