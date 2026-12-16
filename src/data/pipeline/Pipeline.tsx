'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Toggle } from '../../actions/toggle'
import { ToggleGroup } from '../../actions/toggle-group'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { formatInteger } from '../../utils/numerals'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import styles from './pipeline.module.css'

/*
 * Pipeline (§8.19) [D236]: people or work moving through stages: prospects
 * to members, applications to decisions. Composed of `PipelineStage`s, each
 * its heading and count over whatever cards it holds. From 768 px of it, the
 * stages stand side by side as columns (scrolling sideways past four);
 * below, a segmented Toggle Group (§9.4) shows one stage at a time, since
 * columns are unusable on a phone. Moving a card is the app's: a Menu or
 * Select on the card.
 *
 * Implementation (CSS Modules + CVA)
 * - Module: pipeline.module.css; CVA function `pipeline`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: a stage `data-shown` → shown below 768 px; the Toggle Group owns its own.
 * - Parts: base, switcher, stages, stage, stageHead, stageName, stageCount, stageEnd, cards.
 * - Container: `base`; the columns from 768 px of it.
 */
export const pipeline = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof pipeline>

interface PipelineContextValue {
  shown?: string
  headingLevel: 2 | 3 | 4
  locale: string
}

const PipelineContext = React.createContext<PipelineContextValue>({
  headingLevel: 3,
  locale: 'en-US',
})

type StageProps = {
  id?: string
  label?: React.ReactNode
  switcherLabel?: React.ReactNode
}

/** Props for Pipeline: its stages and the phone switcher's name. */
export type PipelineProps = {
  /** The stages: `PipelineStage`s, in order. */
  children: React.ReactNode
  /** The phone switcher's accessible name: "Stage". */
  switcherLabel: string
  /** The stage shown on a phone, controlled. */
  stage?: string
  /** The stage first shown on a phone. Default: the first. */
  defaultStage?: string
  /** Called when the phone switcher shows another stage. */
  onStageChange?: (stage: string) => void
  /** The stage headings' level. Default 3. */
  headingLevel?: 2 | 3 | 4
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale: the switcher's picked stage. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/** Stages side by side, or one at a time on a phone (§8.19). */
export function Pipeline(props: PipelineProps) {
  const { children, switcherLabel, stage, defaultStage, onStageChange, headingLevel = 3, primary, secondary, className } = props
  const { locale } = useLocale()
  const scope = useScopeAttributes()
  // The switcher names each stage from its props, so the server renders it too.
  const stages = React.Children.toArray(children).flatMap((child) =>
    React.isValidElement<StageProps>(child) && child.props.id != null
      ? [
          {
            id: child.props.id,
            label: child.props.switcherLabel ?? child.props.label,
          },
        ]
      : [],
  )
  const [own, setOwn] = React.useState(defaultStage ?? stages[0]?.id)
  const shown = stage ?? own
  return (
    <PipelineContext.Provider value={{ shown, headingLevel, locale }}>
      <div {...scope} className={pipeline({ primary, secondary, className })}>
        <div className={styles.switcher}>
          <ToggleGroup
            variant="segmented"
            label={switcherLabel}
            value={shown == null ? [] : [shown]}
            onValueChange={(next: string[]) => {
              if (next[0] == null) return
              if (stage === undefined) setOwn(next[0])
              onStageChange?.(next[0])
            }}
          >
            {stages.map((item) => (
              <Toggle key={item.id} value={item.id}>
                {item.label}
              </Toggle>
            ))}
          </ToggleGroup>
        </div>
        <div className={styles.stages}>{children}</div>
      </div>
    </PipelineContext.Provider>
  )
}

/** Props for PipelineStage: its id and name, its count, and its cards. */
export type PipelineStageProps = {
  /** A key unique in the pipeline. */
  id: string
  /** Its name, its heading: "Interested". */
  label: React.ReactNode
  /** Its name on the phone switcher, when shorter. Default: `label`. */
  switcherLabel?: React.ReactNode
  /** How many are in it. */
  count?: number
  /** After its heading: an Add button, a Menu. */
  end?: React.ReactNode
  /** Its cards. */
  children?: React.ReactNode
  className?: string
}

/** One stage of a pipeline (§8.19). */
export function PipelineStage(props: PipelineStageProps) {
  const { id, label, count, end, children, className } = props
  const pipeline = React.useContext(PipelineContext)
  const headingId = React.useId()
  const Heading = `h${pipeline.headingLevel}` as 'h2' | 'h3' | 'h4'
  return (
    <section className={cx(styles.stage, className)} data-shown={pipeline.shown === id ? '' : undefined} aria-labelledby={headingId}>
      <div className={styles.stageHead}>
        <Heading id={headingId} className={styles.stageName}>
          {label}
        </Heading>
        {count != null ? <span className={styles.stageCount}>{formatInteger(count, pipeline.locale)}</span> : null}
        {end != null ? <span className={styles.stageEnd}>{end}</span> : null}
      </div>
      <div className={styles.cards}>{children}</div>
    </section>
  )
}
