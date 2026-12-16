'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { Button } from '../../actions/button'
import { Badge } from '../../feedback/badge'
import { Fieldset, FieldsetLegend } from '../../forms/fieldset'
import { Radio } from '../../forms/radio'
import { RadioGroup } from '../../forms/radio-group'
import { useLocale } from '../../utils/ClientProvider'
import { cx } from '../../utils/className'
import { formatInteger } from '../../utils/numerals'
import { primaryScaleVariants, secondaryScaleVariants } from '../../utils/scales'
import { useScopeAttributes } from '../../utils/scope'
import { useIsoLayoutEffect } from '../../utils/useIsoLayoutEffect'
import type { Status } from '../../utils/StatusGlyph'
import { say, type Words } from '../../utils/words'
import styles from './motion.module.css'

/*
 * Motion and Ballot (§12.26) [D229]: a motion as the minutes record it (what
 * was moved, by whom, its status and its tally) and the form a member votes
 * on. The motion's head (reference, what was moved, its status as a Badge,
 * §10.10: adopted success, failed danger, the rest info, each with its word)
 * is the Motion's; what follows is composed: `MotionFacts`, a `MotionTally`
 * of labelled, counted bars, so the result never rests on a bar's length
 * alone, and the text, an amendment's as a Text Diff (§12.23).
 *
 * Implementation (CSS Modules + CVA)
 * - Module: motion.module.css; CVA functions `motion`, `ballot`.
 * - Axes: `primary`, `secondary` → scales module classes. Defaults: none.
 * - States: static; the Ballot's Radios and Button own theirs.
 * - Parts: base, head, number, title, status, facts, fact, factLabel,
 *   factValue, tally, tallyRow, tallyLabel, tallyCount, tallyTrack,
 *   tallyBar, threshold; ballot, ballotNote, ballotActions, voted.
 */
export const motion = cva(styles.base, {
  variants: {
    // Color axes: never defaulted, so an omitted prop inherits the scope [D133].
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

export const ballot = cva(styles.ballot, {
  variants: {
    primary: primaryScaleVariants,
    secondary: secondaryScaleVariants,
  },
})

type Variants = VariantProps<typeof motion>

/** Where a motion stands. */
export type MotionStatus = 'pending' | 'adopted' | 'failed' | 'withdrawn' | 'tabled'

const badgeStatus: Record<MotionStatus, Status> = {
  pending: 'info',
  adopted: 'success',
  failed: 'danger',
  withdrawn: 'info',
  tabled: 'info',
}

/** Props for Motion: what was moved, its status, and what follows. */
export type MotionProps = Omit<React.ComponentPropsWithRef<'article'>, 'title'> & {
  /** What was moved: "That Article IV be amended as follows." */
  title: React.ReactNode
  /** The heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4
  /** Its reference, over the title: "Motion 2027-04". */
  number?: React.ReactNode
  /** Where it stands. */
  status: MotionStatus
  /** The status in words, on its Badge: "Adopted". */
  statusLabel: React.ReactNode
  /** What follows the head: `MotionFacts`, a `MotionTally`, the text (a Text Diff). */
  children?: React.ReactNode
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale: the tally's bars. Never defaulted. */
  secondary?: Variants['secondary']
}

/** A motion as the minutes record it (§12.26). */
export function Motion(props: MotionProps) {
  const { title, headingLevel = 3, number, status, statusLabel, children, primary, secondary, className, ...rest } = props
  const scope = useScopeAttributes()
  const Heading = `h${headingLevel}` as 'h2' | 'h3' | 'h4'
  return (
    <article {...rest} {...scope} className={motion({ primary, secondary, className })}>
      <div className={styles.head}>
        {number != null ? <p className={styles.number}>{number}</p> : null}
        <Heading className={styles.title}>{title}</Heading>
        <div className={styles.status}>
          <Badge status={badgeStatus[status]}>{statusLabel}</Badge>
        </div>
      </div>
      {children}
    </article>
  )
}

/** Props for MotionFacts: `dl` props. */
export type MotionFactsProps = React.ComponentPropsWithRef<'dl'>

/** A motion's facts: `MotionFact`s (moved by, seconded by, date). */
export function MotionFacts(props: MotionFactsProps) {
  const { className, ...rest } = props
  return <dl {...rest} className={cx(styles.facts, className)} />
}

const TallyContext = React.createContext({ total: 0, locale: 'en-US' })

/** Props for MotionTally: its rows, what the motion needed, and the total when not all votes are rows. */
export type MotionTallyProps = {
  /** The rows: `MotionTallyRow`s, one per choice. */
  children: React.ReactNode
  /** What it needed, under the rows: "Two-thirds of votes cast". */
  threshold?: React.ReactNode
  /** The votes the bars measure against. Default: the rows' counts added. */
  total?: number
  className?: string
}

/** The vote, a labelled and counted bar per choice (§12.26). */
export function MotionTally(props: MotionTallyProps) {
  const { children, threshold, total: totalProp, className } = props
  const { locale } = useLocale()
  const total =
    totalProp ??
    React.Children.toArray(children).reduce<number>(
      (sum, child) => sum + (React.isValidElement<{ count?: number }>(child) ? (child.props.count ?? 0) : 0),
      0
    )
  return (
    <TallyContext.Provider value={{ total, locale }}>
      <div className={cx(styles.tally, className)}>
        {children}
        {threshold != null ? <p className={styles.threshold}>{threshold}</p> : null}
      </div>
    </TallyContext.Provider>
  )
}

/** Props for MotionTallyRow: the choice's words and its count. */
export type MotionTallyRowProps = {
  /** The choice: "Yes". */
  label: React.ReactNode
  /** How many voted for it. */
  count: number
}

/** One choice's count (§12.26). */
export function MotionTallyRow({ label, count }: MotionTallyRowProps) {
  const { total, locale } = React.useContext(TallyContext)
  return (
    <div className={styles.tallyRow}>
      <span className={styles.tallyLabel}>{label}</span>
      <span className={styles.tallyCount}>{formatInteger(count, locale)}</span>
      <span className={styles.tallyTrack} aria-hidden="true">
        <span className={styles.tallyBar} style={{ '--tally-ratio': total > 0 ? count / total : 0 } as React.CSSProperties} />
      </span>
    </div>
  )
}

/** Props for MotionFact: its name and its value. */
export type MotionFactProps = { label: React.ReactNode; children: React.ReactNode; className?: string }

/** One fact of a motion: "Moved by Maya Ortiz". */
export function MotionFact({ label, children, className }: MotionFactProps) {
  return (
    <div className={cx(styles.fact, className)}>
      <dt className={styles.factLabel}>{label}</dt>
      <dd className={styles.factValue}>{children}</dd>
    </div>
  )
}

/** One choice on a ballot. */
export interface BallotChoice {
  value: string
  /** Its words: "Yes". */
  label: React.ReactNode
}

/** Props for Ballot: the question, the choices, the person's vote, and the words. */
export type BallotProps = {
  /** What is voted on: the fieldset's legend. */
  question: React.ReactNode
  /** The choices, in order. */
  choices: readonly BallotChoice[]
  /** Called with the choice cast; resolve once it's recorded. */
  onVote: (value: string) => void | Promise<void>
  /** The person's vote, once cast: the ballot then says it instead of asking. */
  vote?: string | null
  /** The vote cast, said as a status: "You voted: Yes", from a function given the choice's words. */
  votedLabel: Words<[choice: React.ReactNode]>
  /** The button's words: "Cast Vote". */
  submitLabel: React.ReactNode
  /** The button's words while the vote is recorded: "Casting…". */
  busyLabel?: React.ReactNode
  /** A note under the question: "Secret ballot: your name isn't kept with your vote." */
  note?: React.ReactNode
  /** Posts the choice under this name with a plain form. */
  name?: string
  disabled?: boolean
  /** Primary Radix scale. Never defaulted [D133]. */
  primary?: Variants['primary']
  /** Secondary Radix scale: the picked choice. Never defaulted. */
  secondary?: Variants['secondary']
  className?: string
}

/** A member's ballot on a motion (§12.26). */
export function Ballot(props: BallotProps) {
  const { question, choices, onVote, vote, votedLabel, submitLabel, busyLabel, note, name, disabled, primary, secondary, className } = props
  const scope = useScopeAttributes()
  const legendId = React.useId()
  const [choice, setChoice] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const cast = vote != null ? choices.find((option) => option.value === vote) : undefined
  // Once the vote is recorded the submit Button goes: focus that was in the ballot moves to the status saying the vote.
  // Only focus the Button's going dropped: a vote that arrives later another way never pulls focus from elsewhere.
  const formRef = React.useRef<HTMLFormElement | null>(null)
  const votedRef = React.useRef<HTMLParagraphElement | null>(null)
  const refocus = React.useRef(false)
  useIsoLayoutEffect(() => {
    if (cast == null || !refocus.current) return
    refocus.current = false
    const active = document.activeElement
    if (active == null || active === document.body || formRef.current?.contains(active)) votedRef.current?.focus()
  }, [cast])

  return (
    <form
      {...scope}
      ref={formRef}
      className={ballot({ primary, secondary, className })}
      onSubmit={async (event) => {
        event.preventDefault()
        if (choice == null || busy) return
        refocus.current = event.currentTarget.contains(document.activeElement)
        setBusy(true)
        try {
          await onVote(choice)
        } catch (error) {
          refocus.current = false
          throw error
        } finally {
          setBusy(false)
        }
      }}
    >
      <Fieldset disabled={disabled || cast != null}>
        <FieldsetLegend id={legendId}>{question}</FieldsetLegend>
        {note != null ? <p className={styles.ballotNote}>{note}</p> : null}
        <RadioGroup aria-labelledby={legendId} name={name} value={cast?.value ?? choice} onValueChange={(next) => setChoice(next as string)}>
          {choices.map((option) => (
            <Radio key={option.value} value={option.value}>
              {option.label}
            </Radio>
          ))}
        </RadioGroup>
      </Fieldset>
      <p ref={votedRef} tabIndex={-1} className={styles.voted} role="status">
        {cast != null ? say(votedLabel, cast.label) : null}
      </p>
      {cast == null ? (
        <div className={styles.ballotActions}>
          <Button type="submit" variant="solid" aria-busy={busy || undefined} disabled={disabled || choice == null}>
            {busy && busyLabel != null ? busyLabel : submitLabel}
          </Button>
        </div>
      ) : null}
    </form>
  )
}
